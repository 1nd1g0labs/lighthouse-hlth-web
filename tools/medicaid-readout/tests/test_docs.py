import shlex
import unittest
from pathlib import Path

from readout import config
from readout.config import RADIUS_LADDER, ZIPS
from readout.draw import slots_for

ROOT = Path(__file__).resolve().parent.parent
FILES = ["docs/method.md", "drafts/readout-template.mdx", "README.md"]

# The five questions every office is asked, as the public method prints them.
QUESTIONS = (
    "The state lists [name] at this office. Is that right?",
    "Do you accept Health First Colorado?",
    "Are you taking new Health First Colorado patients right now?",
    "Who keeps your directory listings up to date?",
    "If someone checked this with you every three months, would you prefer a text, an email, a phone call, or something else?",
)


class DocsTest(unittest.TestCase):
    def test_prose_files_exist_and_follow_voice_rules(self):
        for name in FILES:
            text = (ROOT / name).read_text()
            self.assertNotIn("\u2014", text, name)
            self.assertNotIn("--", text.replace("---\n", ""), name)

    def test_method_states_every_fixed_setting(self):
        text = (ROOT / "docs/method.md").read_text()
        for needle in ("Accepting New Patients", "Health First Colorado (Medicaid)", "10, 30, 50, 100",
                       "80204", "80751", "Family Practice", "Obstetrics", "Gynecology", "Endocrinology", "Pediatrics"):
            self.assertIn(needle, text)

    def test_method_matches_the_settings_the_code_uses(self):
        text = (ROOT / "docs/method.md").read_text()
        for zip_code, city in ZIPS:
            self.assertIn(f"{zip_code} {city}", text)
        self.assertIn(", ".join(str(miles) for miles in RADIUS_LADDER), text)

    def test_method_names_the_cities_for_each_womens_care_filter(self):
        text = (ROOT / "docs/method.md").read_text()
        slots = [slot for slot in slots_for("2027-01") if slot.specialty == "womens_care"]
        for label in ("Obstetrics", "Gynecology"):
            cities = [slot.city for slot in slots if slot.search_specialty == label]
            self.assertIn(f"{label} in {', '.join(cities[:-1])} and {cities[-1]}", text)

    def test_template_carries_the_site_frontmatter_keys(self):
        text = (ROOT / "drafts/readout-template.mdx").read_text()
        front = text.split("---\n")[1]
        for key in ("title", "date", "excerpt", "description", "readTime", "tags", "keywords"):
            self.assertRegex(front, rf"(?m)^{key}:")


class MethodCompletenessTest(unittest.TestCase):
    def setUp(self):
        self.method = " ".join((ROOT / "docs/method.md").read_text().split())

    def test_method_carries_the_five_questions_word_for_word(self):
        for number, question in enumerate(QUESTIONS, start=1):
            self.assertIn(f"{number}. {question}", self.method)

    def test_method_says_how_far_back_a_repeat_office_counts(self):
        self.assertIn("the two months before", self.method)

    def test_method_covers_every_way_a_search_can_end(self):
        for phrase in ("no listing", "already drawn", "from the top"):
            self.assertIn(phrase, self.method)


# The site lives in the same repository, two folders up from this one.
SITE_METHOD = ROOT.parents[1] / "apps/web/content/readouts/colorado-medicaid-directory/method.md"


class SitePageTest(unittest.TestCase):
    def test_readme_says_where_the_finished_page_goes(self):
        readme = (ROOT / "README.md").read_text()
        for needle in ("apps/web/content/readouts/colorado-medicaid-directory/2027-02.mdx", "top of this repository",
                       "refuses to build", "Two words in capitals", "cannot tell", "copy it over"):
            self.assertIn(needle, readme)

    def test_site_copy_of_the_method_matches_this_one(self):
        self.assertEqual(SITE_METHOD.read_text(), (ROOT / "docs/method.md").read_text())


class ReadmeTest(unittest.TestCase):
    def setUp(self):
        self.readme = (ROOT / "README.md").read_text()

    def test_readme_names_each_public_source_with_its_download_date(self):
        self.assertIn("## Public sources", self.readme)
        section = self.readme.split("## Public sources")[1].split("\n## ")[0]
        for needle in ("https://download.cms.gov/nppes/NPI_Files.html", "NPPES_Data_Dissemination_December_2026_V2.zip",
                       "December 28, 2026", "https://www.healthfirstcolorado.gov/find-doctors/"):
            self.assertIn(needle, section)

    def test_readme_says_what_stays_private(self):
        section = self.readme.split("## What stays private")[1].split("\n## ")[0]
        self.assertIn("The clinician list and office-by-office answers are never sold or shared.", section)
        self.assertIn("Published output is aggregate only.", section)

    def test_readme_lists_only_files_that_are_here(self):
        for name in ("readout/config.py", "readout/registry.py", "readout/draw.py", "readout/match.py",
                     "readout/tally.py", "docs/method.md", "drafts/readout-template.mdx"):
            self.assertIn(f"`{name}`", self.readme)
            self.assertTrue((ROOT / name).exists(), name)


class PrivateDataTest(unittest.TestCase):
    """The registry download and the call sheets stay outside the repository."""

    def setUp(self):
        self.readme = (ROOT / "README.md").read_text()

    def test_readme_says_private_data_lives_outside_the_repository(self):
        for needle in ("READOUT_DATA", "outside this repository", "tools/medicaid-readout"):
            self.assertIn(needle, self.readme)

    def test_every_path_in_a_readme_command_starts_at_the_private_folder(self):
        commands = [line.strip().strip("`") for line in self.readme.splitlines()
                    if line.strip().startswith("`python3 -m readout.")]
        self.assertEqual(len(commands), 4)
        paths = [word for command in commands for word in shlex.split(command) if "/" in word]
        self.assertEqual(len(paths), 5)
        for path in paths:
            self.assertTrue(path.startswith("${READOUT_DATA:?is not set}/"), path)

    def test_readme_says_what_happens_when_the_folder_is_not_named(self):
        section = self.readme.split("## Where the private files go")[1].split("\n## ")[0]
        for needle in ("is not set", "inside this repository", "stops"):
            self.assertIn(needle, section)

    def test_private_files_left_here_by_mistake_are_ignored(self):
        ignored = (ROOT / ".gitignore").read_text().split()
        for pattern in ("data/", "*.csv", "*.bak", "*.tmp", "*.zip", "readout.md"):
            self.assertIn(pattern, ignored)

    def test_template_does_not_point_at_a_folder_in_the_repository(self):
        self.assertNotIn("data/", (ROOT / "drafts/readout-template.mdx").read_text())


class DocsFolderTest(unittest.TestCase):
    def test_docs_holds_only_the_method(self):
        self.assertEqual(sorted(path.name for path in (ROOT / "docs").glob("*.md")), ["method.md"])


class OfficeSummaryTest(unittest.TestCase):
    def test_template_limits_what_the_office_summary_may_say(self):
        template = (ROOT / "drafts/readout-template.mdx").read_text()
        for needle in ("TWO OR THREE PLAIN SENTENCES", "COUNTS OR GENERAL STATEMENTS ONLY", "NO QUOTATIONS",
                       "NOTHING THAT COULD IDENTIFY AN OFFICE", "NOTHING THAT READS AS AN OFFER"):
            self.assertIn(needle, template)


class HeldBackFiguresTest(unittest.TestCase):
    def setUp(self):
        self.method = " ".join((ROOT / "docs/method.md").read_text().split())

    def test_method_says_the_draw_can_be_repeated_and_what_is_held_back(self):
        self.assertIn("The draw can be repeated from this page, so a reader could find which offices were called. "
                      "We publish no office's answers, and we hold back any figure that would show how a single "
                      "office answered.", self.method)

    def test_method_gives_the_smallest_group_the_tally_reports(self):
        self.assertIn(f"fewer than {config.MIN_GROUP} listings", self.method)

    def test_method_says_how_none_and_all_are_printed(self):
        for phrase in ('"at most 1"', '"at least"', "no percentage"):
            self.assertIn(phrase, self.method)

    def test_method_says_why_one_missing_figure_holds_back_the_others(self):
        for phrase in ("all four are", "worked out from the other three", "the pooled figures are held back too"):
            self.assertIn(phrase, self.method)

    def test_readme_says_how_the_excerpt_begins_when_the_last_line_is_a_range(self):
        self.assertIn("begin the excerpt the same way", " ".join((ROOT / "README.md").read_text().split()))


class MethodContactTest(unittest.TestCase):
    def test_method_gives_a_mailbox_for_questions_and_corrections(self):
        method = (ROOT / "docs/method.md").read_text()
        self.assertIn("Questions and corrections are welcome at nick@lighthousehlth.com.", method)


if __name__ == "__main__":
    unittest.main()
