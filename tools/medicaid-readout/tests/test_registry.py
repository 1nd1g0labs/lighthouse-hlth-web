import csv
import shutil
import tempfile
import unittest
import zipfile
from pathlib import Path

from readout.registry import classify, extract, normalize_phone

STATE = "Provider Business Practice Location Address State Name"
POSTAL = "Provider Business Practice Location Address Postal Code"
PHONE = "Provider Business Practice Location Address Telephone Number"
CODE = "Healthcare Provider Taxonomy Code_"
SWITCH = "Healthcare Provider Primary Taxonomy Switch_"
COLUMNS = [
    "NPI",
    "Entity Type Code",
    "Provider Last Name (Legal Name)",
    "Provider First Name",
    "Provider Credential Text",
    "Provider First Line Business Practice Location Address",
    "Provider Business Practice Location Address City Name",
    STATE,
    POSTAL,
    PHONE,
    "Last Update Date",
    "NPI Deactivation Date",
    "NPI Reactivation Date",
    *[f"{CODE}{i}" for i in range(1, 16)],
    *[f"{SWITCH}{i}" for i in range(1, 16)],
]
MEMBER = "npidata_pfile_20050523-20261213.csv"
DECOY = "npidata_pfile_20050523-20261213_fileheader.csv"


def base_row(npi="1", state="CO", entity="1", postal="80204", deact="", react="", **taxonomy):
    """One registry row. Taxonomy slots are passed as code_1, switch_1, code_2, ..."""
    row = dict.fromkeys(COLUMNS, "")
    row.update({
        "NPI": npi,
        "Entity Type Code": entity,
        "Provider Last Name (Legal Name)": "RIVERA",
        "Provider First Name": "ANA",
        STATE: state,
        POSTAL: postal,
        PHONE: "9705550100",
        "NPI Deactivation Date": deact,
        "NPI Reactivation Date": react,
    })
    for key, value in taxonomy.items():
        kind, slot = key.split("_")
        row[(CODE if kind == "code" else SWITCH) + slot] = value
    return row


class RegistryTest(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp)
        self.out_csv = self.tmp / "out.csv"

    def make_zip(self, rows):
        data = self.tmp / MEMBER
        with open(data, "w", newline="") as handle:
            writer = csv.DictWriter(handle, fieldnames=COLUMNS, quoting=csv.QUOTE_ALL)
            writer.writeheader()
            writer.writerows(rows)
        header_only = self.tmp / DECOY
        with open(header_only, "w", newline="") as handle:
            csv.writer(handle, quoting=csv.QUOTE_ALL).writerow(COLUMNS)
        zip_path = self.tmp / "registry.zip"
        with zipfile.ZipFile(zip_path, "w") as archive:
            archive.write(header_only, DECOY)  # listed first, so "first match" is not enough
            archive.write(data, MEMBER)
        return zip_path

    def test_normalize_phone_forms(self):
        for raw in ("970-555-0100", "(970) 555-0100", "9705550100", "1-970-555-0100"):
            self.assertEqual(normalize_phone(raw), "9705550100")

    def test_classify_primary_switch_wins(self):
        row = base_row(code_1="207R00000X", switch_1="N", code_2="207RE0101X", switch_2="Y")
        self.assertEqual(classify(row), "endocrinology")

    def test_classify_unlisted_specialty_is_none(self):
        self.assertIsNone(classify(base_row(code_1="207RC0000X", switch_1="Y")))

    def test_extract_filters_and_counts(self):
        rows = [
            base_row(npi="1", state="CO", code_1="208000000X", switch_1="Y"),                      # kept
            base_row(npi="2", state="TX", code_1="208000000X", switch_1="Y"),                      # other state
            base_row(npi="3", state="CO", code_1="207Q00000X", switch_1="Y", deact="01/05/2024"),  # deactivated
            base_row(npi="4", state="CO", code_1="207Q00000X", switch_1="Y",
                     deact="01/05/2024", react="03/01/2024"),                                      # kept, reactivated
            base_row(npi="5", state="CO", entity="2", code_1="207Q00000X", switch_1="Y"),          # organization
            base_row(npi="6", state="CO", code_1="207V00000X", switch_1="Y", postal="805251234"),  # kept, zip5
            base_row(npi="7", state="CO", code_1="207RE0101X", switch_1="Y"),                      # kept
        ]
        counts = extract(self.make_zip(rows), self.out_csv)
        self.assertEqual(counts, {"pediatrics": 1, "womens_care": 1, "primary_care": 1, "endocrinology": 1})
        with open(self.out_csv, newline="") as handle:
            out = {r["npi"]: r for r in csv.DictReader(handle)}
        self.assertEqual(set(out), {"1", "4", "6", "7"})
        self.assertEqual(out["6"]["zip5"], "80525")


if __name__ == "__main__":
    unittest.main()
