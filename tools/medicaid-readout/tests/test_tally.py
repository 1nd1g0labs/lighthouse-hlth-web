import contextlib
import csv
import io
import shutil
import tempfile
import unittest
from pathlib import Path

from readout.config import SPECIALTY_CODES
from readout.draw import SHEET_COLUMNS, slots_for
from readout.tally import Funnel, IncompleteSheet, by_specialty, funnel, load_calls, main, render_markdown, wilson


def rewrite(path, change):
    """Read the sheet's rows, let `change` edit the list, and save it back."""
    with open(path, newline="") as handle:
        rows = list(csv.DictReader(handle))
    change(rows)
    with open(path, "w", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=SHEET_COLUMNS)
        writer.writeheader()
        writer.writerows(rows)

SPECIALTIES = list(SPECIALTY_CODES)


def call(reached, right_office, accepts_medicaid, new_patients, month="2027-01", specialty="pediatrics"):
    return {"slot_id": f"{month}-80204-{specialty}", "specialty": specialty, "draw_result": "listed",
            "reached": reached, "right_office": right_office,
            "accepts_medicaid": accepts_medicaid, "new_patients": new_patients}


def no_listing(month="2027-01", specialty="pediatrics"):
    return {"slot_id": f"{month}-80204-{specialty}", "specialty": specialty, "draw_result": "no_listing",
            "reached": "", "right_office": "", "accepts_medicaid": "", "new_patients": ""}


def rows_with(drawn, confirmed, month="2027-01"):
    """`drawn` listings spread evenly over the four specialties, the first `confirmed` saying yes to everything."""
    return [call("yes", "yes", "yes", "yes", month, SPECIALTIES[i % 4]) if i < confirmed
            else call("no", "na", "na", "na", month, SPECIALTIES[i % 4])
            for i in range(drawn)]


def rows_for_months(months, drawn_each, confirmed_each):
    return [row for month in months for row in rows_with(drawn_each, confirmed_each, month)]


def rows_by_specialty(month, confirmed=None, drawn=None):
    """Ten listings for each specialty and five of them saying yes to everything, unless told otherwise."""
    confirmed, drawn = confirmed or {}, drawn or {}
    return [call("yes", "yes", "yes", "yes", month, specialty) if i < confirmed.get(specialty, 5)
            else call("no", "na", "na", "na", month, specialty)
            for specialty in SPECIALTIES for i in range(drawn.get(specialty, 10))]


QUARTER = ("2026-11", "2026-12", "2027-01")


def write_sheet_with(path, overrides, month="2027-01"):
    """A complete 40-row sheet (every office said yes), then `overrides` applied per slot_id."""
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=SHEET_COLUMNS, restval="")
        writer.writeheader()
        for slot in slots_for(month):
            row = {"slot_id": slot.slot_id, "month": slot.month, "specialty": slot.specialty, "draw_result": "listed",
                   "reached": "yes", "right_office": "yes", "accepts_medicaid": "yes", "new_patients": "yes"}
            row.update(overrides.get(slot.slot_id, {}))
            writer.writerow(row)


class TallyTest(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp)
        self.path = self.tmp / "calls.csv"

    def test_wilson_known_values(self):
        lo, hi = wilson(20, 40)
        self.assertEqual((round(lo, 3), round(hi, 3)), (0.352, 0.648))
        lo, hi = wilson(0, 10)
        self.assertEqual((round(lo, 4), round(hi, 4)), (0.0, 0.2775))

    def test_funnel_counts(self):
        rows = [call("yes", "yes", "yes", "yes"), call("yes", "yes", "yes", "waitlist"),
                call("yes", "no", "na", "na"), call("no", "na", "na", "na"), no_listing()]
        self.assertEqual(funnel(rows),
                         Funnel(drawn=4, no_listing=1, reached=3, right_office=2, accepts_medicaid=2, confirmed=1))

    def test_by_specialty_splits_the_same_counts(self):
        split = by_specialty(rows_with(drawn=40, confirmed=20))
        self.assertEqual(list(split), SPECIALTIES)
        self.assertEqual([(f.drawn, f.confirmed) for f in split.values()], [(10, 5)] * 4)

    def test_blank_outcome_names_the_slot(self):
        for slot_id in ("2027-01-80204-pediatrics", "2027-01-80631-endocrinology"):
            write_sheet_with(self.path, {slot_id: {"reached": ""}})
            with self.assertRaisesRegex(IncompleteSheet, slot_id):
                load_calls([self.path])

    def test_every_incomplete_slot_is_named_at_once(self):
        write_sheet_with(self.path, {"2027-01-80010-pediatrics": {"draw_result": ""},
                                     "2027-01-80751-primary_care": {"new_patients": "maybe"}})
        with self.assertRaises(IncompleteSheet) as caught:
            load_calls([self.path])
        self.assertIn("2027-01-80010-pediatrics", str(caught.exception))
        self.assertIn("2027-01-80751-primary_care", str(caught.exception))

    def test_typed_case_and_spaces_are_accepted(self):
        write_sheet_with(self.path, {"2027-01-80204-pediatrics": {"reached": " Yes ", "new_patients": "Waitlist"}})
        result = funnel(load_calls([self.path]))
        self.assertEqual((result.drawn, result.reached, result.confirmed), (40, 40, 39))

    def test_no_listing_row_needs_no_outcomes(self):
        write_sheet_with(self.path, {"2027-01-80751-endocrinology": {
            "draw_result": "no_listing", "reached": "", "right_office": "", "accepts_medicaid": "", "new_patients": ""}})
        result = funnel(load_calls([self.path]))
        self.assertEqual((result.drawn, result.no_listing), (39, 1))

    def test_markdown_month_block(self):
        text = render_markdown("2027-01", rows_with(drawn=40, confirmed=20), quarter_rows=[])
        self.assertIn("Of 40 listings the state's search showed as accepting new patients", text)
        self.assertIn("20 said they are taking new Medicaid patients (50%, likely range 35% to 65%)", text)
        self.assertNotIn("By specialty", text)      # shown only once a full quarter exists
        self.assertNotIn("No listing within 100 miles", text)

    def test_markdown_reports_searches_with_no_listing(self):
        rows = rows_with(drawn=38, confirmed=19) + [no_listing(), no_listing()]
        self.assertIn("No listing within 100 miles for 2 searches.", render_markdown("2027-01", rows, []))
        rows = rows_with(drawn=39, confirmed=19) + [no_listing()]
        self.assertIn("No listing within 100 miles for 1 search.", render_markdown("2027-01", rows, []))

    def test_markdown_quarter_sections(self):
        quarter = rows_for_months(["2026-11", "2026-12", "2027-01"], drawn_each=40, confirmed_each=20)
        text = render_markdown("2027-01", rows_with(drawn=40, confirmed=20), quarter_rows=quarter)
        self.assertIn("By specialty", text)
        self.assertIn("Pooled over three months: 60 of 120", text)
        self.assertIn("Pediatrics: 15 of 30 said they are taking new Medicaid patients", text)

    def test_two_months_is_not_a_quarter(self):
        two = rows_for_months(["2026-12", "2027-01"], drawn_each=40, confirmed_each=20)
        self.assertNotIn("By specialty", render_markdown("2027-01", rows_with(40, 20), quarter_rows=two))

    def test_a_month_with_fewer_than_ten_listings_is_refused(self):
        for rows in ([no_listing(), no_listing()], rows_with(drawn=9, confirmed=4) + [no_listing()] * 31):
            with self.assertRaisesRegex(ValueError, "fewer than 10 listings"):
                render_markdown("2027-01", rows, quarter_rows=[])

    def test_command_writes_the_readout_and_pools_earlier_months(self):
        for month in QUARTER:
            sterling = {f"{month}-80751-{specialty}": {"new_patients": "no"} for specialty in SPECIALTIES}
            write_sheet_with(self.tmp / month / "calls.csv", sterling, month=month)
        with contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(main(["2027-01"], data_root=self.tmp), 0)
        text = (self.tmp / "2027-01" / "readout.md").read_text()
        self.assertIn("36 said they are taking new Medicaid patients (90%", text)
        self.assertIn("Pooled over three months: 108 of 120", text)
        self.assertIn("Endocrinology: 27 of 30", text)

    def test_command_writes_nothing_for_an_incomplete_sheet(self):
        write_sheet_with(self.tmp / "2027-01" / "calls.csv", {"2027-01-80204-pediatrics": {"reached": ""}})
        said = io.StringIO()
        with contextlib.redirect_stderr(said):
            self.assertEqual(main(["2027-01"], data_root=self.tmp), 1)
        self.assertIn("2027-01-80204-pediatrics: reached is blank", said.getvalue())
        self.assertFalse((self.tmp / "2027-01" / "readout.md").exists())

    def test_a_sheet_from_another_month_is_refused(self):
        write_sheet_with(self.tmp / "2027-02" / "calls.csv", {}, month="2027-02")   # folder says February
        rows = load_calls([self.tmp / "2027-02" / "calls.csv"])
        with self.assertRaisesRegex(ValueError, "2027-02"):
            render_markdown("2027-01", rows, quarter_rows=[])      # asked for January


class HeldBackTest(unittest.TestCase):
    """Anyone can repeat the draw and find which offices were called. A count of none or of all
    would then show how each of them answered, so it is never printed as it is."""

    def test_a_count_of_none_prints_as_at_most_1_with_no_percentage(self):
        text = render_markdown("2027-01", rows_with(drawn=40, confirmed=0), [])
        for line in ("- at most 1 answered within two calls", "- at most 1 confirmed the listed provider at that office",
                     "- at most 1 said they accept Health First Colorado",
                     "- at most 1 said they are taking new Medicaid patients\n"):
            self.assertIn(line, text)
        self.assertNotIn("- 0 ", text)
        self.assertNotIn("%", text)

    def test_a_count_of_every_listing_prints_as_at_least_one_fewer_with_no_percentage(self):
        text = render_markdown("2027-01", rows_with(drawn=40, confirmed=40), [])
        for line in ("- at least 39 answered within two calls", "- at least 39 confirmed the listed provider at that office",
                     "- at least 39 said they accept Health First Colorado",
                     "- at least 39 said they are taking new Medicaid patients\n"):
            self.assertIn(line, text)
        self.assertNotIn("- 40 ", text)
        self.assertNotIn("%", text)

    def test_only_the_lines_that_are_all_or_none_are_printed_as_ranges(self):
        rows = [call("yes", "yes", "yes", "yes" if i < 20 else "no") for i in range(40)]
        text = render_markdown("2027-01", rows, [])
        self.assertIn("- at least 39 answered within two calls", text)
        self.assertIn("- at least 39 said they accept Health First Colorado", text)
        self.assertIn("- 20 said they are taking new Medicaid patients (50%, likely range 35% to 65%)", text)

    def test_one_kind_of_care_at_none_holds_back_all_four_and_keeps_the_pooled_line(self):
        quarter = [row for month in QUARTER for row in rows_by_specialty(month, confirmed={"endocrinology": 0})]
        text = render_markdown("2027-01", rows_by_specialty("2027-01", confirmed={"endocrinology": 0}), quarter)
        self.assertIn("Pooled over three months: 45 of 120", text)
        self.assertIn("The four kinds of care are not shown separately this month.", text)
        for name in ("Pediatrics:", "Women's care:", "Primary care:", "Endocrinology:"):
            self.assertNotIn(name, text)

    def test_one_kind_of_care_at_all_holds_back_all_four(self):
        quarter = [row for month in QUARTER for row in rows_by_specialty(month, confirmed={"pediatrics": 10})]
        text = render_markdown("2027-01", rows_by_specialty("2027-01", confirmed={"pediatrics": 10}), quarter)
        self.assertIn("Pooled over three months: 75 of 120", text)
        self.assertNotIn("Pediatrics:", text)
        self.assertNotIn("Primary care:", text)

    def test_one_kind_of_care_with_fewer_than_ten_listings_holds_back_all_four(self):
        few = {"drawn": {"endocrinology": 3}, "confirmed": {"endocrinology": 1}}
        quarter = [row for month in QUARTER for row in rows_by_specialty(month, **few)]
        text = render_markdown("2027-01", rows_by_specialty("2027-01", **few), quarter)
        self.assertIn("Pooled over three months: 48 of 99", text)
        self.assertIn("The four kinds of care are not shown separately this month.", text)
        self.assertNotIn("Endocrinology:", text)
        self.assertNotIn("Pediatrics:", text)

    def test_a_month_printed_as_a_range_holds_back_the_pooled_figures_while_it_is_in_the_pool(self):
        quarter = rows_with(40, 0, "2026-11") + rows_with(40, 20, "2026-12") + rows_with(40, 20, "2027-01")
        text = render_markdown("2027-01", rows_with(40, 20, "2027-01"), quarter)
        self.assertIn("- 20 said they are taking new Medicaid patients (50%", text)     # January itself is exact
        self.assertIn("## By specialty, three months pooled", text)
        self.assertIn("Held back this month.", text)
        self.assertNotIn("Pooled over three months:", text)     # 40 of 120 less the two exact months is November
        self.assertNotIn("Pediatrics:", text)

    def test_three_exact_months_and_four_exact_kinds_of_care_print_as_before(self):
        quarter = [row for month in QUARTER for row in rows_by_specialty(month)]
        text = render_markdown("2027-01", rows_by_specialty("2027-01"), quarter)
        self.assertIn("- Endocrinology: 15 of 30 said they are taking new Medicaid patients (50%, likely range", text)
        self.assertIn("Pooled over three months: 60 of 120 said they are taking new Medicaid patients (50%", text)
        self.assertNotIn("Held back", text)
        self.assertNotIn("not shown separately", text)


class SheetChecksTest(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp)
        self.path = self.tmp / "calls.csv"

    def run_main(self, month):
        said = io.StringIO()
        with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(said):
            code = main([month], data_root=self.tmp)
        return code, said.getvalue()

    def test_exact_half_percentages_round_up(self):
        self.assertIn("23 said they are taking new Medicaid patients (58%,", render_markdown("2027-01", rows_with(40, 23), []))
        self.assertIn("5 said they are taking new Medicaid patients (13%,", render_markdown("2027-01", rows_with(40, 5), []))

    def test_a_missing_row_and_a_repeated_row_are_named(self):
        write_sheet_with(self.path, {})

        def change(rows):
            rows.append(dict(rows[3]))          # 80204 endocrinology pasted twice
            del rows[10]                        # 80909 primary_care deleted
        rewrite(self.path, change)
        with self.assertRaises(IncompleteSheet) as caught:
            load_calls([self.path])
        self.assertIn("2027-01-80909-primary_care: this row is missing", str(caught.exception))
        self.assertIn("2027-01-80204-endocrinology: this row appears 2 times", str(caught.exception))

    def test_a_row_that_is_not_one_of_the_months_slots_is_refused(self):
        write_sheet_with(self.path, {})
        rewrite(self.path, lambda rows: rows[0].update(slot_id="2027-01-80999-pediatrics"))
        with self.assertRaisesRegex(IncompleteSheet, "2027-01-80999-pediatrics"):
            load_calls([self.path])

    def test_rows_with_every_cell_empty_are_ignored(self):
        write_sheet_with(self.path, {})
        with open(self.path, "a", newline="") as handle:
            handle.write("," * (len(SHEET_COLUMNS) - 1) + "\r\n")
        self.assertEqual(funnel(load_calls([self.path])).drawn, 40)

    def test_specialty_comes_from_the_slot_not_the_cell(self):
        write_sheet_with(self.path, {})
        rewrite(self.path, lambda rows: [row.update(specialty="pediatric") for row in rows])
        self.assertEqual([part.drawn for part in by_specialty(load_calls([self.path])).values()], [10, 10, 10, 10])

    def test_an_office_not_reached_cannot_carry_answers(self):
        write_sheet_with(self.path, {"2027-01-80631-pediatrics": {"reached": "no"}})    # still yes, yes, yes
        with self.assertRaisesRegex(IncompleteSheet, "2027-01-80631-pediatrics: reached is no, so right_office must be na"):
            load_calls([self.path])

    def test_an_answer_cannot_be_na_when_the_answer_before_it_is_yes(self):
        write_sheet_with(self.path, {
            "2027-01-80631-pediatrics": {"new_patients": "na"},
            "2027-01-80204-pediatrics": {"accepts_medicaid": "na", "new_patients": "na"},
            "2027-01-80751-endocrinology": {"right_office": "na", "accepts_medicaid": "na", "new_patients": "na"}})
        with self.assertRaises(IncompleteSheet) as caught:
            load_calls([self.path])
        said = str(caught.exception)
        self.assertIn("2027-01-80631-pediatrics: accepts_medicaid is yes, so new_patients cannot be na", said)
        self.assertIn("2027-01-80204-pediatrics: right_office is yes, so accepts_medicaid cannot be na", said)
        self.assertIn("2027-01-80751-endocrinology: reached is yes, so right_office cannot be na", said)
        self.assertEqual(said.count("cannot be na"), 3)

    def test_na_is_still_right_after_a_no_or_an_unsure(self):
        write_sheet_with(self.path, {
            "2027-01-80631-pediatrics": {"right_office": "no", "accepts_medicaid": "na", "new_patients": "na"},
            "2027-01-80204-pediatrics": {"accepts_medicaid": "no", "new_patients": "na"},
            "2027-01-80751-endocrinology": {"accepts_medicaid": "unsure", "new_patients": "na"}})
        self.assertEqual(len(load_calls([self.path])), 40)

    def test_a_no_listing_row_cannot_carry_a_listing_or_answers(self):
        write_sheet_with(self.path, {"2027-01-80751-endocrinology": {
            "draw_result": "no_listing", "listing_phone": "970-555-0100"}})               # and four yes answers
        with self.assertRaises(IncompleteSheet) as caught:
            load_calls([self.path])
        self.assertIn("2027-01-80751-endocrinology: draw_result is no_listing but listing_phone is filled in", str(caught.exception))
        self.assertIn("2027-01-80751-endocrinology: draw_result is no_listing but reached is 'yes'", str(caught.exception))

    def test_a_sheet_saved_with_a_byte_order_mark_still_tallies(self):
        write_sheet_with(self.path, {})
        self.path.write_bytes(b"\xef\xbb\xbf" + self.path.read_bytes())
        rows = load_calls([self.path])
        self.assertEqual(rows[0]["slot_id"], "2027-01-80204-pediatrics")
        self.assertIn("Of 40 listings", render_markdown("2027-01", rows, []))

    def test_searches_where_every_listing_was_a_repeat_get_their_own_line(self):
        blank = {"reached": "", "right_office": "", "accepts_medicaid": "", "new_patients": ""}
        write_sheet_with(self.path, {"2027-01-81101-endocrinology": {"draw_result": "all_repeats", **blank},
                                     "2027-01-80751-endocrinology": {"draw_result": "no_listing", **blank}})
        rows = load_calls([self.path])
        result = funnel(rows)
        self.assertEqual((result.drawn, result.no_listing, result.all_repeats), (38, 1, 1))
        text = render_markdown("2027-01", rows, [])
        self.assertIn("No listing within 100 miles for 1 search.", text)
        self.assertIn("For 1 search, every listing within 100 miles was an office already drawn.", text)

    def test_an_earlier_sheet_filed_in_the_wrong_folder_is_not_pooled(self):
        write_sheet_with(self.tmp / "2026-11" / "calls.csv", {}, month="2026-11")
        write_sheet_with(self.tmp / "2026-12" / "calls.csv", {}, month="2026-11")      # November's sheet again
        write_sheet_with(self.tmp / "2027-01" / "calls.csv", {}, month="2027-01")
        code, said = self.run_main("2027-01")
        self.assertEqual(code, 1)
        self.assertIn("2026-12", said)
        self.assertFalse((self.tmp / "2027-01" / "readout.md").exists())

    def test_a_failed_tally_removes_the_earlier_readout(self):
        write_sheet_with(self.tmp / "2027-01" / "calls.csv", {})
        self.assertEqual(self.run_main("2027-01")[0], 0)
        rewrite(self.tmp / "2027-01" / "calls.csv", lambda rows: rows[0].update(reached=""))
        self.assertEqual(self.run_main("2027-01")[0], 1)
        self.assertFalse((self.tmp / "2027-01" / "readout.md").exists())

    def test_a_month_that_is_not_a_month_is_refused_plainly(self):
        (self.tmp / "jan").mkdir()
        code, said = self.run_main("jan")
        self.assertNotEqual(code, 0)
        self.assertIn("2027-01", said)             # the message shows what a month looks like



if __name__ == "__main__":
    unittest.main()
