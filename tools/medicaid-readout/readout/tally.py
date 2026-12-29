"""Turn the month's filled call sheet into the published figures.

The call sheets are private. They are read from the folder named by READOUT_DATA,
which must be outside this repository.

Usage: python3 -m readout.tally <month>      (reads <month>/calls.csv in the data folder, writes readout.md beside it)
"""

import math
import sys
from collections import Counter
from dataclasses import dataclass
from pathlib import Path

from readout.config import MIN_GROUP, SPECIALTY_CODES
from readout.draw import DRAW_RESULTS, clean, earlier_month, month_of, read_sheet, slots_for
from readout.private import NotPrivate, data_folder

_ALLOWED = {
    "reached": ("yes", "no"),
    "right_office": ("yes", "no", "na"),
    "accepts_medicaid": ("yes", "no", "unsure", "na"),
    "new_patients": ("yes", "no", "waitlist", "unsure", "na"),
}
_AFTER_REACHED = ("right_office", "accepts_medicaid", "new_patients")
_IN_ORDER = tuple(_ALLOWED)  # each question is asked only when the one before it was answered yes
_LISTING_CELLS = ("listing_name", "listing_phone")
_SPECIALTY_NAMES = {"pediatrics": "Pediatrics", "womens_care": "Women's care",
                    "primary_care": "Primary care", "endocrinology": "Endocrinology"}
_Z = 1.96  # 95 percent


class IncompleteSheet(Exception):
    """A call sheet has blank, unrecognized or contradictory cells, or the wrong rows. The message names each one."""


@dataclass
class Funnel:
    drawn: int
    no_listing: int
    reached: int
    right_office: int
    accepts_medicaid: int
    confirmed: int
    all_repeats: int = 0


def wilson(successes: int, n: int) -> tuple[float, float]:
    """95 percent Wilson interval for a share. With nothing drawn the share could be anything."""
    if n == 0:
        return (0.0, 1.0)
    share = successes / n
    scale = 1 + _Z ** 2 / n
    center = (share + _Z ** 2 / (2 * n)) / scale
    half = _Z * math.sqrt(share * (1 - share) / n + _Z ** 2 / (4 * n ** 2)) / scale
    return (max(0.0, center - half), min(1.0, center + half))


def _problem(slot: str, column: str, value: str, allowed: tuple[str, ...]) -> str:
    state = "is blank" if not value else f"is {value!r}"
    return f"{slot}: {column} {state} (use {', '.join(allowed)})"


def _check_row(slot: str, row: dict[str, str]) -> list[str]:
    """Clean one row's cells in place and return what is wrong with it."""
    row["draw_result"] = clean(row.get("draw_result"))
    if row["draw_result"] not in DRAW_RESULTS:
        return [_problem(slot, "draw_result", row["draw_result"], DRAW_RESULTS)]
    for column in _ALLOWED:
        row[column] = clean(row.get(column))
    problems = []
    if row["draw_result"] == "listed":
        problems += [_problem(slot, column, row[column], allowed)
                     for column, allowed in _ALLOWED.items() if row[column] not in allowed]
        if row["reached"] == "no":
            problems += [f"{slot}: reached is no, so {column} must be na (it is {row[column]!r})"
                         for column in _AFTER_REACHED if row[column] in _ALLOWED[column] and row[column] != "na"]
        problems += [f"{slot}: {before} is yes, so {column} cannot be na"
                     for before, column in zip(_IN_ORDER, _IN_ORDER[1:])
                     if row[before] == "yes" and row[column] == "na"]
    else:
        result = row["draw_result"]
        problems += [f"{slot}: draw_result is {result} but {column} is filled in"
                     for column in _LISTING_CELLS if (row.get(column) or "").strip()]
        problems += [f"{slot}: draw_result is {result} but {column} is {row[column]!r}"
                     for column in _ALLOWED if row[column] not in ("", "na")]
    return problems


def _check_sheet(path: Path, sheet: list[dict[str, str]]) -> list[str]:
    """Check that the sheet holds exactly its month's 40 slots, and check every row."""
    sheet[:] = [row for row in sheet if any((cell or "").strip() for cell in row.values() if isinstance(cell, str))]
    ids = [(row.get("slot_id") or "").strip() for row in sheet]
    month = next((month_of(slot_id) for slot_id in ids if month_of(slot_id)), None)
    if month is None:
        return [f"{path}: no slot ids found. Is this the call sheet, saved as CSV?"]
    expected = {slot.slot_id: slot for slot in slots_for(month)}
    seen = Counter(ids)
    problems = [f"{slot_id}: this row is missing from the sheet" for slot_id in expected if seen[slot_id] == 0]
    problems += [f"{slot_id}: this row appears {seen[slot_id]} times" for slot_id in expected if seen[slot_id] > 1]
    for slot_id, row in zip(ids, sheet):
        if slot_id not in expected:
            problems.append(f"{path}: slot_id {slot_id!r} is not one of the 40 slots for {month}")
            continue
        row["slot_id"] = slot_id
        row["specialty"] = expected[slot_id].specialty   # from the slot, never the typed cell
        problems += _check_row(slot_id, row)
    return problems


def load_calls(paths: list[Path]) -> list[dict[str, str]]:
    """Read call sheets. Raises IncompleteSheet rather than ever counting a blank cell as a no."""
    rows, problems = [], []
    for path in paths:
        _, sheet = read_sheet(path)
        problems += _check_sheet(path, sheet)
        rows += sheet
    if problems:
        raise IncompleteSheet("The call sheet is not finished:\n" + "\n".join(problems))
    return rows


def funnel(rows: list[dict[str, str]]) -> Funnel:
    """Each stage counts only offices that said yes at every earlier stage."""
    listed = [row for row in rows if row["draw_result"] == "listed"]
    reached = [row for row in listed if row["reached"] == "yes"]
    right_office = [row for row in reached if row["right_office"] == "yes"]
    accepts = [row for row in right_office if row["accepts_medicaid"] == "yes"]
    confirmed = [row for row in accepts if row["new_patients"] == "yes"]
    return Funnel(drawn=len(listed),
                  no_listing=sum(row["draw_result"] == "no_listing" for row in rows),
                  all_repeats=sum(row["draw_result"] == "all_repeats" for row in rows),
                  reached=len(reached), right_office=len(right_office),
                  accepts_medicaid=len(accepts), confirmed=len(confirmed))


def by_specialty(rows: list[dict[str, str]]) -> dict[str, Funnel]:
    return {key: funnel([row for row in rows if row["specialty"] == key]) for key in SPECIALTY_CODES}


def _share_percent(part: int, whole: int) -> int:
    """Whole percent, exact halves rounded up. Integer arithmetic: 23 of 40 is 57.5 and must print 58."""
    return (200 * part + whole) // (2 * whole)


def _bound_percent(share: float) -> int:
    return math.floor(share * 100 + 0.5)


def _count(part: int, whole: int) -> str:
    """A count as it is printed. The draw can be repeated, so anyone can find which offices were called;
    a count of none or of all would then show how each of them answered. Those two print as a range."""
    if part == 0:
        return "at most 1"
    if part == whole:
        return f"at least {whole - 1}"
    return str(part)


def _exact(result: Funnel) -> bool:
    """True when the group is large enough and its last line prints as a plain count."""
    return result.drawn >= MIN_GROUP and 0 < result.confirmed < result.drawn


def _confirmed_text(result: Funnel) -> str:
    """'said ... (50%, likely range 35% to 65%)'. A line printed as a range carries no percentage:
    the percentage would give the count away."""
    text = "said they are taking new Medicaid patients"
    if not _exact(result):
        return text
    low, high = wilson(result.confirmed, result.drawn)
    share = _share_percent(result.confirmed, result.drawn)
    return f"{text} ({share}%, likely range {_bound_percent(low)}% to {_bound_percent(high)}%)"


def _months(rows: list[dict[str, str]]) -> set[str]:
    # From slot_id, not the month column: spreadsheet apps rewrite "2027-01" as a date.
    return {row["slot_id"][:7] for row in rows}


def _searches(count: int) -> str:
    return "1 search" if count == 1 else f"{count} searches"


def render_markdown(month: str, month_rows: list[dict[str, str]], quarter_rows: list[dict[str, str]]) -> str:
    """The block to publish for `month`. Specialty and pooled figures appear only with three months of calls."""
    other_months = sorted(_months(month_rows) - {month})
    if other_months:
        raise ValueError(f"The sheet for {month} holds slots from {', '.join(other_months)}. Is it the right file?")
    result = funnel(month_rows)
    if result.drawn < MIN_GROUP:
        raise ValueError(f"{month} has {result.drawn} listings. The method does not publish a figure that rests on "
                         f"fewer than {MIN_GROUP} listings, so there is no month block to write.")
    lines = [
        f"Of {result.drawn} listings the state's search showed as accepting new patients:",
        f"- {_count(result.reached, result.drawn)} answered within two calls",
        f"- {_count(result.right_office, result.drawn)} confirmed the listed provider at that office",
        f"- {_count(result.accepts_medicaid, result.drawn)} said they accept Health First Colorado",
        f"- {_count(result.confirmed, result.drawn)} {_confirmed_text(result)}",
    ]
    if result.no_listing:
        lines += ["", f"No listing within 100 miles for {_searches(result.no_listing)}."]
    if result.all_repeats:
        lines += ["", f"For {_searches(result.all_repeats)}, every listing within 100 miles was an office already drawn."]
    if len(_months(quarter_rows)) == 3:
        lines += ["", "## By specialty, three months pooled", ""]
        lines += _pooled_lines(quarter_rows)
    return "\n".join(lines) + "\n"


def _pooled_lines(quarter_rows: list[dict[str, str]]) -> list[str]:
    """The three month figures, less whatever would let a reader work out a figure that was held back."""
    pooled = funnel(quarter_rows)
    each_month = [funnel([row for row in quarter_rows if row["slot_id"][:7] == month])
                  for month in sorted(_months(quarter_rows))]
    if not _exact(pooled) or not all(_exact(month) for month in each_month):
        # The pooled count less the two months printed as plain counts is the third month's count.
        return ["Held back this month. One of the three months was printed as a range, "
                "and the pooled figures would show the count behind it."]
    lines = []
    parts = by_specialty(quarter_rows)
    if all(_exact(part) for part in parts.values()):
        lines += [f"- {_SPECIALTY_NAMES[key]}: {part.confirmed} of {part.drawn} {_confirmed_text(part)}"
                  for key, part in parts.items()]
    else:
        # The four add up to the pooled figure, so one missing line could be found from the other three.
        lines.append("The four kinds of care are not shown separately this month. One of them would have to be "
                     "held back, and it could be worked out from the other three.")
    return lines + ["", f"Pooled over three months: {pooled.confirmed} of {pooled.drawn} {_confirmed_text(pooled)}"]


def _load_month(data_root: Path, month: str) -> list[dict[str, str]]:
    """One month's sheet, refused when its rows belong to a different month than its folder."""
    rows = load_calls([data_root / month / "calls.csv"])
    wrong = sorted(_months(rows) - {month})
    if wrong:
        raise ValueError(f"The sheet in {data_root / month} holds slots from {', '.join(wrong)}. "
                         "Is it in the right folder?")
    return rows


def main(argv: list[str], data_root: Path | None = None) -> int:
    if len(argv) != 1:
        print(__doc__.strip().splitlines()[-1], file=sys.stderr)
        return 2
    try:
        data_root = data_root or data_folder()
    except NotPrivate as error:
        print(error, file=sys.stderr)
        return 2
    month = argv[0]
    try:
        earlier = [earlier_month(month, back) for back in (2, 1)]
    except ValueError as error:
        print(error, file=sys.stderr)
        return 2
    sheet = data_root / month / "calls.csv"
    if not sheet.exists():
        print(f"No call sheet at {sheet}.", file=sys.stderr)
        return 1
    out = sheet.with_name("readout.md")
    try:
        month_rows = _load_month(data_root, month)
        quarter_rows = []
        if all((data_root / name / "calls.csv").exists() for name in earlier):
            quarter_rows = [row for name in earlier for row in _load_month(data_root, name)] + month_rows
        text = render_markdown(month, month_rows, quarter_rows)
    except (IncompleteSheet, ValueError) as error:
        print(error, file=sys.stderr)
        if out.exists():
            out.unlink()
            print(f"Removed the earlier {out}. It no longer matches the sheet.", file=sys.stderr)
        return 1
    out.write_text(text, encoding="utf-8")
    print(f"Wrote {out}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
