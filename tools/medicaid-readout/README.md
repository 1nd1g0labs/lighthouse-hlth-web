# Lighthouse HLTH Medicaid directory readout

Tools for a monthly check of Colorado's public Medicaid provider search
(Health First Colorado, Find a Doctor). Each month 40 listings are drawn by
hand from the search, each office gets one short phone call, and the tally
turns the call sheet into the published figures.

These tools live in the Lighthouse HLTH site repository, under
`tools/medicaid-readout`. The code, the method and the tests are public.
The registry download and the call sheets are private and are kept in a
folder outside this repository.

## Where the private files go

Pick a folder outside this repository and name it once per terminal, with
its full path:

`export READOUT_DATA=/path/to/your/private/readout-data`

Every command below reads and writes there. `readout.tally` reads
`READOUT_DATA` itself; the other commands take full paths. If `READOUT_DATA`
is not set, each command stops and says so. A command also stops when a path
is inside this repository, because the repository is public.

## What is here

- `readout/config.py` holds the fixed settings: specialty codes, the ten ZIP
  codes, the search radius steps, and the first month.
- `readout/registry.py` builds a list of Colorado clinicians in four
  specialties from the national provider registry file. The list is a starting
  point for checking listings. It is never published.
- `readout/draw.py` writes the month's blank call sheet.
- `readout/match.py` checks each drawn listing against the registry list.
- `readout/tally.py` turns the filled call sheet into the published figures.
- `readout/private.py` keeps private files out of this repository. Every
  command refuses a path inside it.
- `docs/method.md` is the public method.
- `drafts/readout-template.mdx` is the page template for one month.

## Monthly routine

Run every command from `tools/medicaid-readout`, with `READOUT_DATA` set.
The example month is February 2027.

1. **Make the sheet.**
   `python3 -m readout.draw 2027-02 "${READOUT_DATA:?is not set}/2027-02/calls.csv"`
   It prints which result number to take in every search this month. It will
   not overwrite a sheet that already exists.
2. **Draw by hand** in a browser, following `docs/method.md`. For each of the
   40 rows fill `draw_result` and `radius_used`. `draw_result` is `listed`,
   `no_listing` (nothing within 100 miles) or `all_repeats` (every listing was
   an office already drawn). For a `listed` row also fill `listing_name`,
   `listing_phone`, `listing_address` and `skipped_duplicates`.
3. **Check the draw.**
   `python3 -m readout.match "${READOUT_DATA:?is not set}/2027-02/calls.csv" "${READOUT_DATA:?is not set}/registry/co_registry_2026-12.csv"`
   It fills the two registry columns and lists any office phone already drawn
   this month or in the two months before. Redraw those rows at the next place
   on the list, then run it again. Each run keeps the sheet as it was in
   `calls.csv.bak`.
4. **Make the calls**, asking the five questions in `docs/method.md`. Fill
   `reached`, `right_office`, `accepts_medicaid`, `new_patients`,
   `listing_owner`, `confirm_channel` and `call_dates`.
5. **Tally.**
   `python3 -m readout.tally 2027-02`
   It writes `readout.md` beside the sheet. If any row is unfinished, missing,
   repeated or contradicts itself, it lists every one, writes nothing, and
   removes any earlier `readout.md` for that month. From the third month on,
   the file also carries each specialty and a three month total.
6. **Write the page.** Copy `drafts/readout-template.mdx`, replace every
   placeholder in capital letters, and paste in the month block from
   `readout.md`. Read it once more for any office or clinician name.
   If the last line of the month block reads "at most 1" or "at least",
   begin the excerpt the same way ("At most 1 of 40 offices ..."). Never
   type the exact count in its place.
   Save it as
   `apps/web/content/readouts/colorado-medicaid-directory/2027-02.mdx`, counted
   from the top of this repository. The site
   refuses to build when template text is left in, when the title, the date
   or the excerpt's figures disagree with the file name or the month block,
   when a section is empty, or when a file in that folder is misnamed.
   Two words in capitals in a row also stop it, so reword two acronyms side
   by side. It cannot tell whether a sentence names an office, so the
   read-through above still matters.

The sheet is a plain CSV file. Any spreadsheet app can edit it. Save it as CSV.

The site shows the method from its own copy of `docs/method.md`. If the method
changes, copy it over
`apps/web/content/readouts/colorado-medicaid-directory/method.md` in this
repository. A test here fails when the two differ.

## Refreshing the registry list

The national registry publishes a full file each month at
https://download.cms.gov/nppes/NPI_Files.html. Download the newest one into
the `registry` folder of your private data folder and run:

`python3 -m readout.registry "${READOUT_DATA:?is not set}/registry/<file>.zip" "${READOUT_DATA:?is not set}/registry/co_registry_<year>-<month>.csv"`

The file is about 1.1 GB. The command reads it without unpacking it.

## Registry list, December 2026 file

Built on December 28, 2026 from `NPPES_Data_Dissemination_December_2026_V2.zip`.
Active individual clinicians with a Colorado practice address:

- Pediatrics: 2,302
- Women's care: 1,965
- Primary care: 12,690
- Endocrinology: 195
- Total: 17,152

These are registry counts. They do not say who takes Medicaid. A clinician is
counted under a specialty when it is their primary specialty in the registry,
or, when their primary specialty is not one of the four, when it is the first
of the four they list. So each count includes some clinicians whose main
specialty is something else.

## Public sources

Everything here is built from public sources. Nothing else goes in.

- National provider registry (NPPES) monthly file, from
  https://download.cms.gov/nppes/NPI_Files.html. File
  `NPPES_Data_Dissemination_December_2026_V2.zip`, 1,137,535,408 bytes,
  downloaded December 28, 2026.
- Colorado's public provider search,
  https://www.healthfirstcolorado.gov/find-doctors/. Searched by hand each
  month. One results page was loaded once on December 28, 2026 to learn the
  page layout. It is not readout data.
- The specialty codes in `readout/config.py` are public taxonomy codes,
  checked against live registry records on December 28, 2026.

When a new registry file is downloaded, add a line with its name, size and
date.

## What stays private

The registry download and the call sheets, which name offices, are kept in
the private data folder outside this repository. Every command
refuses a path inside this repository. Sheets, backups, downloads and
readout files left here by mistake are also ignored by git, as a second
guard. Published output is aggregate only.

The clinician list and office-by-office answers are never sold or shared.

Calls are not recorded. The call sheets hold no patient information.

## Tests

```
python3 -m unittest discover -s tests -v
```

The tests use only what ships with Python and never touch the network.
