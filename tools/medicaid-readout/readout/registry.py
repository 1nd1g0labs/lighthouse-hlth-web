"""Build the internal Colorado clinician list from the national registry file.

Usage: python3 -m readout.registry <zip_path> <out_csv>
"""

import csv
import io
import sys
import zipfile
from pathlib import Path

from readout.config import SPECIALTY_CODES
from readout.private import NotPrivate, private_path

OUT_COLUMNS = ["npi", "last_name", "first_name", "credential", "specialty", "taxonomy_code",
               "address", "city", "zip5", "phone", "last_update_date"]

_PRACTICE = "Provider Business Practice Location Address "
_CODE = "Healthcare Provider Taxonomy Code_"
_SWITCH = "Healthcare Provider Primary Taxonomy Switch_"
_SLOTS = range(1, 16)
_KEY_BY_CODE = {code: key for key, codes in SPECIALTY_CODES.items() for code in codes}


def normalize_phone(raw: str) -> str:
    """Digits only, without a leading country code 1."""
    digits = "".join(ch for ch in raw if ch.isdigit())
    if len(digits) == 11 and digits.startswith("1"):
        digits = digits[1:]
    return digits


def _listed_code(row: dict[str, str]) -> str | None:
    """The taxonomy code that decides the row's specialty, if any is listed."""
    for slot in _SLOTS:
        if row.get(f"{_SWITCH}{slot}") == "Y" and row.get(f"{_CODE}{slot}") in _KEY_BY_CODE:
            return row[f"{_CODE}{slot}"]
    for slot in _SLOTS:
        if row.get(f"{_CODE}{slot}") in _KEY_BY_CODE:
            return row[f"{_CODE}{slot}"]
    return None


def classify(row: dict[str, str]) -> str | None:
    """Specialty key for a registry row: the primary code if listed, else the first listed code."""
    code = _listed_code(row)
    return _KEY_BY_CODE[code] if code else None


def _is_deactivated(row: dict[str, str]) -> bool:
    return bool(row.get("NPI Deactivation Date")) and not row.get("NPI Reactivation Date")


def _data_member(archive: zipfile.ZipFile) -> str:
    for name in archive.namelist():
        base = name.rsplit("/", 1)[-1]
        if base.startswith("npidata_pfile_") and base.endswith(".csv") and not base.endswith("_fileheader.csv"):
            return name
    raise ValueError("no npidata_pfile_ data file found in the archive")


def extract(zip_path: Path, out_csv: Path) -> dict[str, int]:
    """Stream the registry zip and write active Colorado clinicians in the four specialties."""
    counts = dict.fromkeys(SPECIALTY_CODES, 0)
    out_csv.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(zip_path) as archive, \
            archive.open(_data_member(archive)) as raw, \
            open(out_csv, "w", newline="") as out_handle:
        reader = csv.DictReader(io.TextIOWrapper(raw, encoding="utf-8", errors="replace", newline=""))
        writer = csv.DictWriter(out_handle, fieldnames=OUT_COLUMNS)
        writer.writeheader()
        for row in reader:
            if row.get("Entity Type Code") != "1" or row.get(f"{_PRACTICE}State Name") != "CO":
                continue
            if _is_deactivated(row):
                continue
            code = _listed_code(row)
            if code is None:
                continue
            specialty = _KEY_BY_CODE[code]
            counts[specialty] += 1
            writer.writerow({
                "npi": row["NPI"],
                "last_name": row.get("Provider Last Name (Legal Name)", ""),
                "first_name": row.get("Provider First Name", ""),
                "credential": row.get("Provider Credential Text", ""),
                "specialty": specialty,
                "taxonomy_code": code,
                "address": row.get("Provider First Line Business Practice Location Address", ""),
                "city": row.get(f"{_PRACTICE}City Name", ""),
                "zip5": row.get(f"{_PRACTICE}Postal Code", "")[:5],
                "phone": normalize_phone(row.get(f"{_PRACTICE}Telephone Number", "")),
                "last_update_date": row.get("Last Update Date", ""),
            })
    return counts


def main(argv: list[str]) -> int:
    if len(argv) != 2:
        print(__doc__.strip().splitlines()[-1], file=sys.stderr)
        return 2
    try:
        download, out_csv = private_path(argv[0]), private_path(argv[1])
    except NotPrivate as error:
        print(error, file=sys.stderr)
        return 2
    counts = extract(download, out_csv)
    for specialty, count in counts.items():
        print(f"{specialty}: {count}")
    print(f"total: {sum(counts.values())}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
