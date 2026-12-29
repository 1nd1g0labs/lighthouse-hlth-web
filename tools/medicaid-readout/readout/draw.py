"""Write the month's blank call sheet: 40 slots, one per specialty in each ZIP code.

Usage: python3 -m readout.draw <month> <out_csv>      (month looks like 2027-01)
"""

import csv
import re
import sys
from dataclasses import asdict, dataclass
from pathlib import Path

from readout.config import FIRST_MONTH, SPECIALTY_CODES, ZIPS
from readout.private import private_path
from readout.registry import normalize_phone

SHEET_COLUMNS = [
    "slot_id", "month", "zip", "city", "specialty", "search_specialty", "position",
    "draw_result", "radius_used", "listing_name", "listing_phone", "listing_address", "skipped_duplicates",
    "registry_status", "registry_npi",
    "reached", "right_office", "accepts_medicaid", "new_patients",
    "listing_owner", "confirm_channel", "call_dates", "notes",
]

# How a search can end: a listing was drawn, the list was empty at 100 miles,
# or every listing on it was an office already drawn.
DRAW_RESULTS = ("listed", "no_listing", "all_repeats")

# The specialty to pick in the state's search for each of our specialty keys.
_SEARCH_SPECIALTY = {"pediatrics": "Pediatrics", "primary_care": "Family Practice", "endocrinology": "Endocrinology"}
_WOMENS_CARE_FILTERS = ("Obstetrics", "Gynecology")  # even ZIP index, odd ZIP index
_MONTH = re.compile(r"\d{4}-(0[1-9]|1[0-2])")
_SLOT_ID = re.compile(r"(\d{4}-(?:0[1-9]|1[0-2]))-\d{5}-\w+")


@dataclass(frozen=True)
class Slot:
    slot_id: str
    month: str
    zip: str
    city: str
    specialty: str
    search_specialty: str
    position: int


def _month_number(month: str) -> int:
    if not _MONTH.fullmatch(month):
        raise ValueError(f"month must look like 2027-01, got {month!r}")
    year, number = month.split("-")
    return int(year) * 12 + int(number)


def earlier_month(month: str, back: int) -> str:
    """The month `back` months before `month`, in the same 2027-01 form."""
    index = _month_number(month) - 1 - back
    return f"{index // 12:04d}-{index % 12 + 1:02d}"


def month_of(slot_id: str) -> str | None:
    """The month a slot id belongs to, or None when the text is not a slot id."""
    found = _SLOT_ID.fullmatch(slot_id.strip())
    return found.group(1) if found else None


def position_for(month: str) -> int:
    """Which result to take from the search this month: 1 to 10, moving one place each month."""
    return (_month_number(month) - _month_number(FIRST_MONTH)) % 10 + 1


def slots_for(month: str) -> list[Slot]:
    position = position_for(month)
    slots = []
    for index, (zip_code, city) in enumerate(ZIPS):
        for specialty in SPECIALTY_CODES:
            search = _SEARCH_SPECIALTY.get(specialty) or _WOMENS_CARE_FILTERS[index % 2]
            slots.append(Slot(f"{month}-{zip_code}-{specialty}", month, zip_code, city, specialty, search, position))
    return slots


def write_sheet(month: str, out_csv: Path) -> None:
    """Write the blank sheet. Never overwrites: an existing file may hold a month of calls."""
    slots = slots_for(month)
    out_csv.parent.mkdir(parents=True, exist_ok=True)
    with open(out_csv, "x", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=SHEET_COLUMNS, restval="")
        writer.writeheader()
        writer.writerows(asdict(slot) for slot in slots)


def read_sheet(path: Path) -> tuple[list[str], list[dict[str, str]]]:
    """(column names, rows) of a call sheet. Spreadsheet apps may add a byte-order mark; it is dropped."""
    with open(path, newline="", encoding="utf-8-sig") as handle:
        reader = csv.DictReader(handle)
        return list(reader.fieldnames or []), list(reader)


def clean(cell: str | None) -> str:
    """A typed cell as the tools compare it: no stray spaces, lower case."""
    return (cell or "").strip().lower()


def is_duplicate(phone: str, seen: set[str]) -> bool:
    """True when this office phone, in any written form, was already drawn."""
    return normalize_phone(phone) in seen


def drawn_phones(rows: list[dict[str, str]]) -> set[str]:
    """Office phones of every listing drawn on a sheet."""
    phones = {normalize_phone(row.get("listing_phone") or "")
              for row in rows if clean(row.get("draw_result")) == "listed"}
    return phones - {""}


def duplicate_slots(rows: list[dict[str, str]], earlier_phones: frozenset[str] | set[str] = frozenset()) -> list[str]:
    """Slot ids whose office phone repeats an earlier slot's, or one drawn in an earlier month. Redraw these."""
    seen = set(earlier_phones)
    repeats = []
    for row in rows:
        phone = normalize_phone(row.get("listing_phone") or "")
        if clean(row.get("draw_result")) != "listed" or not phone:
            continue
        if is_duplicate(phone, seen):
            repeats.append(row["slot_id"])
        seen.add(phone)
    return repeats


def main(argv: list[str]) -> int:
    if len(argv) != 2:
        print(__doc__.strip().splitlines()[-1], file=sys.stderr)
        return 2
    month = argv[0]
    try:
        out_csv = private_path(argv[1])
        write_sheet(month, out_csv)
    except FileExistsError:
        print(f"{out_csv} already exists. Not overwriting it.", file=sys.stderr)
        return 1
    except ValueError as error:  # a month that is not a month, or a path inside the repository
        print(error, file=sys.stderr)
        return 2
    print(f"Wrote 40 slots for {month} to {out_csv}. Take result number {position_for(month)} in each search.")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
