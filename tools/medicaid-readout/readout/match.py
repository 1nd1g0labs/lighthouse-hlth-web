"""Check each drawn listing against the internal registry list, before any call is made.

Usage: python3 -m readout.match <sheet_csv> <registry_csv>
"""

import csv
import os
import re
import shutil
import sys
from collections import Counter
from pathlib import Path

from readout.draw import clean, drawn_phones, duplicate_slots, earlier_month, month_of, read_sheet
from readout.private import NotPrivate, private_path
from readout.registry import normalize_phone

# The state's cards show people as "Last, First". A company can also carry a
# comma ("Some Clinic, P.C."), so a legal suffix after the comma means a company.
_COMPANY_SUFFIXES = {"pc", "pllc", "llc", "llp", "lp", "inc", "ltd", "corp", "pa"}


def _norm(text: str) -> str:
    return " ".join(text.casefold().split()).strip(" .,")


def _first_token(text: str) -> str:
    tokens = _norm(text).split()
    return tokens[0].strip(".,") if tokens else ""


def _person(name: str) -> tuple[str, str] | None:
    """(last, first) for a listing that names a person, else None."""
    last, comma, rest = name.partition(",")
    if not comma or re.sub(r"[^a-z]", "", rest.casefold()) in _COMPANY_SUFFIXES:
        return None
    first = _first_token(rest)
    return (_norm(last), first) if first else None


def match_listing(name: str, phone: str, registry: list[dict[str, str]]) -> tuple[str, str]:
    """(registry_status, registry_npi) for one drawn listing."""
    person = _person(name)
    if person is None:
        return ("organization", "")
    named = [row for row in registry
             if (_norm(row["last_name"]), _first_token(row["first_name"])) == person]
    if not named:
        return ("no_match", "")
    digits = normalize_phone(phone)
    for row in named:
        if digits and normalize_phone(row.get("phone", "")) == digits:
            return ("match_phone", row["npi"])
    return ("match_name", named[0]["npi"])


def annotate(sheet_csv: Path, registry_csv: Path) -> None:
    """Fill registry_status and registry_npi for every drawn listing. Other cells are kept as they are.

    The sheet as it was is kept beside it as <name>.bak.
    """
    columns, rows = read_sheet(sheet_csv)
    shared = sorted({name.strip() or "(no name)" for name in columns if columns.count(name) > 1})
    if shared:
        raise ValueError(f"{sheet_csv} has more than one column with the same heading: {', '.join(shared)}. "
                         "Rewriting it would lose cells. Give each column its own heading, then run this again.")
    _, registry = read_sheet(registry_csv)
    for row in rows:
        if clean(row.get("draw_result")) == "listed":
            row["registry_status"], row["registry_npi"] = match_listing(
                row.get("listing_name") or "", row.get("listing_phone") or "", registry)
    temp = sheet_csv.with_name(sheet_csv.name + ".tmp")
    with open(temp, "w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=columns)
        writer.writeheader()
        writer.writerows(rows)
    shutil.copy2(sheet_csv, sheet_csv.with_name(sheet_csv.name + ".bak"))
    os.replace(temp, sheet_csv)


def _earlier_phones(sheet_csv: Path, rows: list[dict[str, str]]) -> set[str]:
    """Office phones drawn in the two months before this sheet's month, read from the sibling month folders."""
    month = next((month_of(row.get("slot_id") or "") for row in rows if month_of(row.get("slot_id") or "")), None)
    phones: set[str] = set()
    if month is None:
        return phones
    for back in (1, 2):
        earlier = sheet_csv.parent.parent / earlier_month(month, back) / sheet_csv.name
        if earlier.exists():
            phones |= drawn_phones(read_sheet(earlier)[1])
    return phones


def main(argv: list[str]) -> int:
    if len(argv) != 2:
        print(__doc__.strip().splitlines()[-1], file=sys.stderr)
        return 2
    try:
        sheet_csv, registry_csv = private_path(argv[0]), private_path(argv[1])
    except NotPrivate as error:
        print(error, file=sys.stderr)
        return 2
    try:
        annotate(sheet_csv, registry_csv)
    except ValueError as error:
        print(error, file=sys.stderr)
        return 1
    _, rows = read_sheet(sheet_csv)
    states = Counter(clean(row.get("draw_result")) or "not drawn yet" for row in rows)
    print("Rows: " + ", ".join(f"{count} {state}" for state, count in sorted(states.items())))
    statuses = Counter(row["registry_status"] for row in rows if clean(row.get("draw_result")) == "listed")
    for status, count in sorted(statuses.items()):
        print(f"{status}: {count}")
    repeats = duplicate_slots(rows, _earlier_phones(sheet_csv, rows))
    if repeats:
        print("These slots repeat an office phone already drawn this month or in the two months before. "
              "Redraw them at the next place on the list:")
        for slot_id in repeats:
            print(f"  {slot_id}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
