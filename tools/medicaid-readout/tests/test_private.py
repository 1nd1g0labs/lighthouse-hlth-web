import contextlib
import io
import os
import shutil
import tempfile
import unittest
from pathlib import Path
from unittest import mock

from readout import draw, match, registry, tally
from readout.private import NotPrivate, data_folder, private_path, repository_root

HERE = Path(__file__).resolve().parent.parent      # tools/medicaid-readout
IN_A_REPOSITORY = repository_root() is not None


def quiet(run, argv):
    """Run a command and return its exit code and what it said on the error stream."""
    said = io.StringIO()
    with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(said):
        return run(argv), said.getvalue()


def without_the_variable():
    """The environment with READOUT_DATA taken out, for the length of a with block."""
    patched = mock.patch.dict(os.environ)
    patched.start()
    os.environ.pop("READOUT_DATA", None)
    return patched


@unittest.skipUnless(IN_A_REPOSITORY, "these tools are not inside a repository here")
class PrivatePathTest(unittest.TestCase):
    """A path for private files is refused anywhere inside the repository these tools sit in."""

    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp)

    def test_the_repository_is_the_one_these_tools_sit_in(self):
        self.assertTrue((repository_root() / ".git").exists())
        self.assertIn(repository_root(), HERE.parents)

    def test_a_path_inside_the_repository_is_refused(self):
        for inside in (HERE / "data" / "2027-02" / "calls.csv", HERE / "calls.csv",
                       repository_root() / "private" / "registry.zip"):
            with self.assertRaisesRegex(NotPrivate, "inside this repository"):
                private_path(inside)

    def test_a_relative_path_is_judged_from_where_the_command_runs(self):
        with contextlib.chdir(HERE), self.assertRaisesRegex(NotPrivate, "inside this repository"):
            private_path("private/2027-02/calls.csv")
        with contextlib.chdir(self.tmp):
            self.assertEqual(private_path("calls.csv"), Path("calls.csv"))

    def test_a_path_outside_the_repository_is_accepted(self):
        self.assertEqual(private_path(self.tmp / "calls.csv"), self.tmp / "calls.csv")

    def test_the_home_sign_is_expanded(self):
        self.assertEqual(private_path("~/readout-data/calls.csv"), Path.home() / "readout-data" / "calls.csv")


class DataFolderTest(unittest.TestCase):
    """The private data folder is the one named by READOUT_DATA, and nothing else."""

    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp)

    def folder(self, value):
        with mock.patch.dict(os.environ, {"READOUT_DATA": value}):
            return data_folder()

    def test_the_folder_is_the_one_named(self):
        self.assertEqual(self.folder(str(self.tmp)), self.tmp)
        self.assertEqual(self.folder(f"{self.tmp}/"), self.tmp)

    def test_the_home_sign_is_expanded(self):
        self.assertEqual(self.folder("~/readout-data"), Path.home() / "readout-data")

    def test_unset_empty_or_blank_is_refused(self):
        for value in ("", "   "):
            with self.assertRaisesRegex(NotPrivate, "READOUT_DATA is not set"):
                self.folder(value)
        patched = without_the_variable()
        self.addCleanup(patched.stop)
        with self.assertRaisesRegex(NotPrivate, "READOUT_DATA is not set"):
            data_folder()

    def test_a_folder_that_is_not_a_full_path_is_refused(self):
        for value in ("private", "./private/", "data", "../readout-data"):
            with self.assertRaisesRegex(NotPrivate, "full path"):
                self.folder(value)

    @unittest.skipUnless(IN_A_REPOSITORY, "these tools are not inside a repository here")
    def test_a_folder_inside_the_repository_is_refused(self):
        with self.assertRaisesRegex(NotPrivate, "inside this repository"):
            self.folder(str(HERE / "data"))


@unittest.skipUnless(IN_A_REPOSITORY, "these tools are not inside a repository here")
class CommandsTest(unittest.TestCase):
    """No command reads or writes a private file inside the repository."""

    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp)
        self.inside = HERE / "data" / f"unittest-{os.getpid()}"
        self.addCleanup(shutil.rmtree, self.inside, ignore_errors=True)

    def refused(self, run, argv):
        code, said = quiet(run, argv)
        self.assertEqual(code, 2)
        self.assertIn("inside this repository", said)
        self.assertFalse(self.inside.exists())

    def test_draw_refuses_a_sheet_inside_the_repository(self):
        self.refused(draw.main, ["2027-02", str(self.inside / "calls.csv")])

    def test_match_refuses_a_sheet_or_a_registry_list_inside_the_repository(self):
        self.refused(match.main, [str(self.inside / "calls.csv"), str(self.tmp / "registry.csv")])
        self.refused(match.main, [str(self.tmp / "calls.csv"), str(self.inside / "registry.csv")])

    def test_registry_refuses_a_download_or_a_list_inside_the_repository(self):
        self.refused(registry.main, [str(self.tmp / "download.zip"), str(self.inside / "co_registry.csv")])
        self.refused(registry.main, [str(self.inside / "download.zip"), str(self.tmp / "co_registry.csv")])

    def test_tally_refuses_a_data_folder_inside_the_repository(self):
        with mock.patch.dict(os.environ, {"READOUT_DATA": str(self.inside)}):
            self.refused(tally.main, ["2027-01"])


class TallyDataFolderTest(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp)

    def test_tally_looks_in_the_folder_named_by_READOUT_DATA(self):
        with mock.patch.dict(os.environ, {"READOUT_DATA": str(self.tmp)}):
            code, said = quiet(tally.main, ["2027-01"])
        self.assertEqual(code, 1)
        self.assertIn(f"No call sheet at {self.tmp / '2027-01' / 'calls.csv'}.", said)

    def test_tally_says_so_when_READOUT_DATA_is_not_set(self):
        patched = without_the_variable()
        self.addCleanup(patched.stop)
        with contextlib.chdir(self.tmp):
            code, said = quiet(tally.main, ["2027-01"])
        self.assertEqual(code, 2)
        self.assertIn("READOUT_DATA is not set", said)

    def test_tally_does_not_fall_back_to_a_folder_where_the_command_runs(self):
        (self.tmp / "data" / "2027-01").mkdir(parents=True)
        (self.tmp / "data" / "2027-01" / "calls.csv").write_text("slot_id\n")
        patched = without_the_variable()
        self.addCleanup(patched.stop)
        with contextlib.chdir(self.tmp):
            code, said = quiet(tally.main, ["2027-01"])
        self.assertEqual(code, 2)
        self.assertFalse((self.tmp / "data" / "2027-01" / "readout.md").exists())


if __name__ == "__main__":
    unittest.main()
