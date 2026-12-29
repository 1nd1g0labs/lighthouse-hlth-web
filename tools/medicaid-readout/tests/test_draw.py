import csv
import shutil
import tempfile
import unittest
from collections import Counter
from pathlib import Path

from readout.draw import SHEET_COLUMNS, duplicate_slots, is_duplicate, position_for, slots_for, write_sheet


class DrawTest(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp)
        self.path = self.tmp / "calls.csv"

    def test_position_rotates_monthly(self):
        months = ("2027-01", "2027-02", "2027-10", "2027-11")
        self.assertEqual([position_for(m) for m in months], [1, 2, 10, 1])

    def test_forty_slots_ten_per_specialty(self):
        slots = slots_for("2027-01")
        self.assertEqual(len(slots), 40)
        self.assertEqual(Counter(s.specialty for s in slots),
                         {"pediatrics": 10, "womens_care": 10, "primary_care": 10, "endocrinology": 10})

    def test_womens_care_alternates_filter(self):
        by_id = {s.slot_id: s for s in slots_for("2027-01")}
        self.assertEqual(by_id["2027-01-80204-womens_care"].search_specialty, "Obstetrics")
        self.assertEqual(by_id["2027-01-80010-womens_care"].search_specialty, "Gynecology")

    def test_duplicate_phone_any_format(self):
        seen = {"9705550100"}
        self.assertTrue(is_duplicate("(970) 555-0100", seen) and is_duplicate("970-555-0100", seen))
        self.assertFalse(is_duplicate("970-555-0199", seen))

    def test_one_office_phone_written_three_ways_is_flagged_after_its_first_use(self):
        rows = [{"slot_id": "a", "draw_result": "listed", "listing_phone": "970-555-0100"},
                {"slot_id": "b", "draw_result": "listed", "listing_phone": "(970) 555-0100"},
                {"slot_id": "c", "draw_result": "no_listing", "listing_phone": ""},
                {"slot_id": "d", "draw_result": "listed", "listing_phone": "9705550100"},
                {"slot_id": "e", "draw_result": "listed", "listing_phone": "970-555-0199"}]
        self.assertEqual(duplicate_slots(rows), ["b", "d"])

    def test_sheet_has_all_columns_and_blank_outcomes(self):
        write_sheet("2027-01", self.path)
        with open(self.path, newline="") as handle:
            rows = list(csv.DictReader(handle))
        self.assertEqual(list(rows[0]), SHEET_COLUMNS)
        self.assertEqual(len(rows), 40)
        self.assertEqual(rows[0]["reached"], "")
        self.assertEqual(rows[0]["draw_result"], "")

    def test_write_sheet_refuses_to_overwrite(self):
        self.path.write_text("a month of filled-in calls\n")
        with self.assertRaises(FileExistsError):
            write_sheet("2027-01", self.path)
        self.assertEqual(self.path.read_text(), "a month of filled-in calls\n")

    def test_month_must_be_year_dash_two_digit_month(self):
        for bad in ("2027-1", "2027-13", "January"):
            with self.assertRaises(ValueError):
                slots_for(bad)


class RepeatOfficeTest(unittest.TestCase):
    def test_draw_result_typed_with_a_capital_still_counts(self):
        rows = [{"slot_id": "a", "draw_result": "listed", "listing_phone": "970-555-0100"},
                {"slot_id": "b", "draw_result": " Listed", "listing_phone": "(970) 555-0100"}]
        self.assertEqual(duplicate_slots(rows), ["b"])

    def test_a_phone_drawn_in_an_earlier_month_is_a_repeat(self):
        rows = [{"slot_id": "a", "draw_result": "listed", "listing_phone": "970-555-0100"},
                {"slot_id": "b", "draw_result": "listed", "listing_phone": "970-555-0199"}]
        self.assertEqual(duplicate_slots(rows, earlier_phones={"9705550100"}), ["a"])


if __name__ == "__main__":
    unittest.main()
