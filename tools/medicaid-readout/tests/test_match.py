import contextlib
import csv
import io
import shutil
import tempfile
import unittest
from pathlib import Path

from readout.draw import SHEET_COLUMNS, write_sheet
from readout.match import annotate, main, match_listing

# Made-up people and numbers.
REG = [{"npi": "1", "last_name": "RIVERA", "first_name": "ANA", "phone": "9705550100"},
       {"npi": "2", "last_name": "RIVERA", "first_name": "ANA", "phone": "3035550111"}]


def read_rows(path):
    with open(path, newline="") as handle:
        return list(csv.DictReader(handle))


class MatchTest(unittest.TestCase):
    def test_statuses(self):
        self.assertEqual(match_listing("Rivera, Ana", "(303) 555-0111", REG), ("match_phone", "2"))
        self.assertEqual(match_listing("rivera, ana", "719-555-0000", REG), ("match_name", "1"))
        self.assertEqual(match_listing("Okafor, Lee", "970-555-0100", REG), ("no_match", ""))
        self.assertEqual(match_listing("Example Family Clinic", "970-555-0100", REG), ("organization", ""))

    def test_company_suffix_after_comma_is_organization(self):
        for name in ("Example Pediatrics, P.C.", "Sample Family Care, LLC"):
            self.assertEqual(match_listing(name, "970-555-0100", REG), ("organization", ""))

    def test_middle_name_on_the_listing_still_matches(self):
        self.assertEqual(match_listing("Rivera, Ana Maria", "970-555-0100", REG), ("match_phone", "1"))


class AnnotateTest(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp)
        self.sheet = self.tmp / "calls.csv"
        self.registry = self.tmp / "registry.csv"
        with open(self.registry, "w", newline="") as handle:
            writer = csv.DictWriter(handle, fieldnames=list(REG[0]))
            writer.writeheader()
            writer.writerows(REG)

    def test_annotate_fills_listed_rows_and_keeps_everything_else(self):
        write_sheet("2027-01", self.sheet)
        rows = read_rows(self.sheet)
        rows[0].update(draw_result="listed", listing_name="Rivera, Ana", listing_phone="(303) 555-0111",
                       notes="asked for the office manager")
        rows[1].update(draw_result="no_listing")
        with open(self.sheet, "w", newline="") as handle:
            writer = csv.DictWriter(handle, fieldnames=SHEET_COLUMNS)
            writer.writeheader()
            writer.writerows(rows)

        annotate(self.sheet, self.registry)

        after = read_rows(self.sheet)
        self.assertEqual(len(after), 40)
        self.assertEqual(list(after[0]), SHEET_COLUMNS)
        self.assertEqual((after[0]["registry_status"], after[0]["registry_npi"]), ("match_phone", "2"))
        self.assertEqual(after[0]["notes"], "asked for the office manager")
        self.assertEqual((after[1]["registry_status"], after[1]["registry_npi"]), ("", ""))   # no listing drawn
        self.assertEqual((after[2]["registry_status"], after[2]["registry_npi"]), ("", ""))   # not drawn yet
        self.assertEqual([p.name for p in self.tmp.iterdir() if p.suffix == ".tmp"], [])


class SheetSafetyTest(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp)
        self.registry = self.tmp / "registry.csv"
        with open(self.registry, "w", newline="") as handle:
            writer = csv.DictWriter(handle, fieldnames=list(REG[0]))
            writer.writeheader()
            writer.writerows(REG)

    def drawn_sheet(self, month, cells):
        """A sheet for `month` whose first row is drawn with `cells`."""
        path = self.tmp / month / "calls.csv"
        write_sheet(month, path)
        rows = read_rows(path)
        rows[0].update(cells)
        with open(path, "w", newline="") as handle:
            writer = csv.DictWriter(handle, fieldnames=SHEET_COLUMNS)
            writer.writeheader()
            writer.writerows(rows)
        return path

    def test_capital_letter_and_byte_order_mark_do_not_hide_a_drawn_row(self):
        sheet = self.drawn_sheet("2027-01", {"draw_result": "Listed", "listing_name": "Rivera, Ana",
                                             "listing_phone": "(303) 555-0111"})
        sheet.write_bytes(b"\xef\xbb\xbf" + sheet.read_bytes())
        annotate(sheet, self.registry)
        with open(sheet, newline="", encoding="utf-8-sig") as handle:
            first = next(csv.DictReader(handle))
        self.assertEqual((first["slot_id"], first["registry_status"]), ("2027-01-80204-pediatrics", "match_phone"))

    def test_annotate_keeps_a_backup_of_the_sheet_as_it_was(self):
        sheet = self.drawn_sheet("2027-01", {"draw_result": "listed", "listing_name": "Rivera, Ana",
                                             "listing_phone": "(303) 555-0111"})
        before = sheet.read_bytes()
        annotate(sheet, self.registry)
        self.assertEqual((sheet.parent / "calls.csv.bak").read_bytes(), before)
        self.assertNotEqual(sheet.read_bytes(), before)

    def test_annotate_refuses_two_columns_without_a_name(self):
        sheet = self.drawn_sheet("2027-01", {"draw_result": "listed", "listing_name": "Rivera, Ana"})
        lines = sheet.read_text().splitlines()
        lines = [lines[0] + ",,"] + [line + ",scratch one,scratch two" for line in lines[1:]]
        sheet.write_text("\r\n".join(lines) + "\r\n")
        before = sheet.read_bytes()
        with self.assertRaisesRegex(ValueError, "no name"):
            annotate(sheet, self.registry)
        self.assertEqual(sheet.read_bytes(), before)

    def test_command_flags_an_office_drawn_last_month(self):
        self.drawn_sheet("2027-01", {"draw_result": "listed", "listing_name": "Rivera, Ana",
                                     "listing_phone": "970-555-0100"})
        february = self.drawn_sheet("2027-02", {"draw_result": "listed", "listing_name": "Okafor, Lee",
                                                "listing_phone": "(970) 555-0100"})
        said = io.StringIO()
        with contextlib.redirect_stdout(said):
            self.assertEqual(main([str(february), str(self.registry)]), 0)
        self.assertIn("2027-02-80204-pediatrics", said.getvalue())
        self.assertIn("1 listed", said.getvalue())
        self.assertIn("39 not drawn yet", said.getvalue())


if __name__ == "__main__":
    unittest.main()
