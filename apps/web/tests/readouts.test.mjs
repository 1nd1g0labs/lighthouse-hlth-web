// Checks for lib/readouts.ts, the loader behind /colorado-medicaid-directory.
// Run from apps/web:  node --test tests/readouts.test.mjs
// Needs Node 22.18 or newer, which reads the TypeScript file directly. Nothing to install.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { getAllIssues, getIssue, getMethod } from '../lib/readouts.ts';

const NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

// The month block exactly as readout.md gives it.
const BLOCK = [
  "Of 38 listings the state's search showed as accepting new patients:",
  '- 29 answered within two calls',
  '- 20 confirmed the listed provider at that office',
  '- 20 said they accept Health First Colorado',
  '- 10 said they are taking new Medicaid patients (26%, likely range 15% to 42%)',
].join('\n');

const BLOCK_WITH_EVERY_OPTIONAL_PART = [
  BLOCK,
  '',
  'No listing within 100 miles for 1 search.',
  '',
  'For 1 search, every listing within 100 miles was an office already drawn.',
  '',
  '## By specialty, three months pooled',
  '',
  '- Pediatrics: 9 of 30 said they are taking new Medicaid patients (30%, likely range 17% to 48%)',
  '- Endocrinology: 4 of 28 said they are taking new Medicaid patients (14%, likely range 6% to 31%)',
  '',
  'Pooled over three months: 31 of 118 said they are taking new Medicaid patients (26%, likely range 19% to 35%)',
].join('\n');

function issueText({
  title = 'Colorado Medicaid Directory Check: January 2027',
  date = '"2027-02-03"',
  excerpt = '10 of 38 offices the state lists as accepting new patients said they are taking new Medicaid patients.',
  block = BLOCK,
  told = 'Most offices said the office manager keeps the listing current.',
} = {}) {
  return `---
title: "${title}"
date: ${date}
excerpt: "${excerpt}"
description: "A monthly check of Colorado's public Medicaid provider search. About 40 listings, checked by phone, counts only."
readTime: "3 min read"
tags: ["Colorado", "Medicaid", "Provider directory"]
keywords:
  - Colorado Medicaid provider directory
---

${block}

## What offices told us

${told}

## How we checked

We searched the state's public provider search with "Accepting New Patients" checked, from ten ZIP codes and for four kinds of care.

The full method is on the Directory Check page.

## What this cannot say

- It is about 40 listings, not the whole directory.
`;
}

// A finished issue for any month.
function finished(month, changes = {}) {
  const [year, number] = month.split('-');
  return issueText({
    title: `Colorado Medicaid Directory Check: ${NAMES[Number(number) - 1]} ${year}`,
    date: `"${month}-28"`,
    ...changes,
  });
}

function folder(t, files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'readouts-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  for (const [name, text] of Object.entries(files)) {
    fs.writeFileSync(path.join(dir, name), text);
  }
  return dir;
}

function refused(t, files, ...patterns) {
  const dir = folder(t, files);
  assert.throws(
    () => getAllIssues(dir),
    (error) => {
      for (const pattern of patterns) assert.match(error.message, pattern);
      return true;
    }
  );
}

test('a finished issue loads with its month, title, date and excerpt', (t) => {
  const dir = folder(t, { '2027-01.mdx': issueText() });
  const issues = getAllIssues(dir);
  assert.equal(issues.length, 1);
  assert.equal(issues[0].month, '2027-01');
  assert.equal(issues[0].title, 'Colorado Medicaid Directory Check: January 2027');
  assert.equal(issues[0].date, '2027-02-03');
  assert.match(issues[0].excerpt, /^10 of 38 offices/);
  assert.match(issues[0].content, /Of 38 listings/);
  assert.equal(getIssue('2027-01', dir).month, '2027-01');
  assert.equal(getIssue('2027-02', dir), undefined);
});

test('issues come back newest first', (t) => {
  const dir = folder(t, {
    '2026-12.mdx': finished('2026-12'),
    '2027-02.mdx': finished('2027-02'),
    '2027-01.mdx': finished('2027-01'),
  });
  assert.deepEqual(getAllIssues(dir).map((issue) => issue.month), ['2027-02', '2027-01', '2026-12']);
});

test('a month block with every optional part loads', (t) => {
  const dir = folder(t, { '2027-03.mdx': finished('2027-03', { block: BLOCK_WITH_EVERY_OPTIONAL_PART }) });
  assert.equal(getAllIssues(dir).length, 1);
});

// The method never prints none or all as a plain count: the draw can be repeated,
// so such a figure would show how each office called had answered.
function ranged(last, first = '- 29 answered within two calls') {
  return [
    "Of 38 listings the state's search showed as accepting new patients:",
    first,
    '- 20 confirmed the listed provider at that office',
    '- 20 said they accept Health First Colorado',
    `- ${last} said they are taking new Medicaid patients`,
  ].join('\n');
}
const OFFICES = 'offices the state lists as accepting new patients said they are taking new Medicaid patients.';

test('a last line printed as a range loads when the excerpt begins the same way', (t) => {
  for (const [last, opening] of [['at most 1', 'At most 1 of 38'], ['at least 37', 'At least 37 of 38']]) {
    const dir = folder(t, { '2027-01.mdx': finished('2027-01', { block: ranged(last), excerpt: `${opening} ${OFFICES}` }) });
    assert.equal(getAllIssues(dir).length, 1, last);
  }
});

test('an exact figure typed into the excerpt of a month printed as a range is refused', (t) => {
  const block = ranged('at most 1');
  refused(t, { '2027-01.mdx': finished('2027-01', { block, excerpt: `0 of 38 ${OFFICES}` }) }, /excerpt/, /at most 1 of 38/);
  refused(t, { '2027-01.mdx': finished('2027-01', { block, excerpt: `1 of 38 ${OFFICES}` }) }, /excerpt/);
});

test('a month block that shows none or all as a plain count is refused', (t) => {
  const plain = {
    'none on the last line': ranged('0'),
    'all on the last line': ranged('38'),
    'all on the first line': ranged('at most 1', '- 38 answered within two calls'),
    'none in one kind of care': `${BLOCK}\n\n## By specialty, three months pooled\n\n- Endocrinology: 0 of 28 said they are taking new Medicaid patients`,
    'all in one kind of care': `${BLOCK}\n\n## By specialty, three months pooled\n\n- Pediatrics: 30 of 30 said they are taking new Medicaid patients`,
  };
  for (const [name, block] of Object.entries(plain)) {
    const opening = /^- (at most 1|\d+) said they are taking/m.exec(block)[1];
    const excerpt = `${opening.charAt(0).toUpperCase()}${opening.slice(1)} of 38 ${OFFICES}`;
    const dir = folder(t, { '2027-01.mdx': finished('2027-01', { block, excerpt }) });
    assert.throws(() => getAllIssues(dir), /none or all/, name);
  }
});

test('an unquoted date loads as the same day', (t) => {
  const dir = folder(t, { '2027-01.mdx': issueText({ date: '2027-02-03' }) });
  assert.equal(getAllIssues(dir)[0].date, '2027-02-03');
});

test('a file saved with a byte order mark and Windows line endings loads', (t) => {
  const text = '\uFEFF' + issueText().replace(/\n/g, '\r\n');
  const dir = folder(t, { '2027-01.mdx': text });
  assert.equal(getAllIssues(dir)[0].title, 'Colorado Medicaid Directory Check: January 2027');
});

test('an issue with no title of its own takes the public name and its month', (t) => {
  const text = issueText().replace(/^title:.*\n/m, '');
  assert.doesNotMatch(text, /^title:/m);
  const dir = folder(t, { '2027-01.mdx': text });
  assert.equal(getAllIssues(dir)[0].title, 'Colorado Medicaid Directory Check: January 2027');
});

const LEFTOVERS = {
  'YEAR left in the title': { title: 'Colorado Medicaid Directory Check: January YEAR' },
  'MONTH left in the title': { title: 'Colorado Medicaid Directory Check: MONTH 2027' },
  'MM-DD left in the date': { date: '"2027-MM-DD"' },
  'YYYY left in the date': { date: '"YYYY-02-05"' },
  'DRAWN left in the excerpt': { excerpt: '10 of DRAWN offices said they are taking new Medicaid patients.' },
  'CONFIRMED left in the excerpt': { excerpt: 'CONFIRMED of 38 offices said they are taking new Medicaid patients.' },
  'the paste instruction left under the block': { block: `${BLOCK}\n\nFROM data/MONTH/readout.md HERE` },
  'the first summary instruction': { told: 'Most offices said the manager keeps it. TWO OR THREE PLAIN SENTENCES.' },
  'the who-keeps-listings instruction': { told: 'Most offices said the manager keeps it. WHO KEEPS LISTINGS UP TO DATE, AND HOW OFFICES WOULD LIKE TO BE ASKED.' },
  'the counts-only instruction': { told: 'Most offices said the manager keeps it. COUNTS OR GENERAL STATEMENTS ONLY.' },
  'the no-quotations instruction': { told: 'Most offices said the manager keeps it. NO QUOTATIONS.' },
  'the no-names instruction': { told: 'Most offices said the manager keeps it. NO OFFICE, CLINIC OR CLINICIAN NAMES.' },
  'the identify-an-office instruction': { told: 'Most offices said the manager keeps it. NOTHING THAT COULD IDENTIFY AN OFFICE.' },
  'the no-offer instruction': { told: 'Most offices said the manager keeps it. NOTHING THAT READS AS AN OFFER OR A SERVICE FOR SALE.' },
};

for (const [name, changes] of Object.entries(LEFTOVERS)) {
  test(`template text is refused: ${name}`, (t) => {
    refused(t, { '2027-01.mdx': issueText(changes) }, /2027-01\.mdx/, /template text/);
  });
}

test('last month\'s file saved under a new month is refused', (t) => {
  refused(t, { '2027-02.mdx': finished('2027-01') }, /2027-02\.mdx/, /title/, /February 2027/);
});

test('an empty title is refused', (t) => {
  refused(t, { '2027-01.mdx': issueText({ title: '' }) }, /2027-01\.mdx/, /title/);
});

for (const date of ['"2027-2-5"', '"02/05/2027"', '"February 5, 2027"', '"2027-02-30"', '""']) {
  test(`a date that is not a real YYYY-MM-DD day is refused: ${date}`, (t) => {
    refused(t, { '2027-01.mdx': issueText({ date }) }, /2027-01\.mdx/, /date/);
  });
}

test('a publication date before the month it covers is refused', (t) => {
  refused(t, { '2027-01.mdx': issueText({ date: '"2026-12-31"' }) }, /2027-01\.mdx/, /date/);
});

test('an issue with no month block is refused', (t) => {
  refused(t, { '2027-01.mdx': issueText({ block: 'Calls went well this month.' }) }, /2027-01\.mdx/, /month block/);
});

test('a month block cut short is refused', (t) => {
  const cut = BLOCK.split('\n').slice(0, 4).join('\n');
  refused(t, { '2027-01.mdx': issueText({ block: cut }) }, /2027-01\.mdx/, /month block/);
});

test('an excerpt whose figures differ from the month block is refused', (t) => {
  const excerpt = '32 of 38 offices the state lists as accepting new patients said they are taking new Medicaid patients.';
  refused(t, { '2027-01.mdx': issueText({ excerpt }) }, /2027-01\.mdx/, /excerpt/, /10 of 38/);
});

test('an excerpt that does not open with the figures is refused', (t) => {
  refused(t, { '2027-01.mdx': issueText({ excerpt: 'About a quarter of offices said yes.' }) }, /2027-01\.mdx/, /excerpt/);
});

test('a section left empty is refused by name', (t) => {
  refused(t, { '2027-01.mdx': issueText({ told: '' }) }, /2027-01\.mdx/, /What offices told us/, /empty/);
});

for (const name of ['2027-1.mdx', '2027-01.md', '2027-01.MDX', '2027-01 copy.mdx', '2027-01.mdx.txt', '2027_01.mdx', '2027-13.mdx', 'January 2027.mdx', 'notes.txt']) {
  test(`a file that is not named for a month is refused by name: ${name}`, (t) => {
    const month = name.startsWith('2027-13') ? '2027-12' : '2027-01';
    const dir = folder(t, { '2026-12.mdx': finished('2026-12'), [name]: finished(month) });
    assert.throws(() => getAllIssues(dir), (error) => error.message.includes(`"${name}"`) && /2027-01\.mdx/.test(error.message));
  });
}

test('the method file and hidden files are not issues', (t) => {
  const dir = folder(t, { 'method.md': '# How the readout is made\n\nText.\n', '.DS_Store': 'x' });
  assert.deepEqual(getAllIssues(dir), []);
});

test('a folder that does not exist has no issues', () => {
  assert.deepEqual(getAllIssues(path.join(os.tmpdir(), 'readouts-does-not-exist')), []);
});

test('the method comes back without its own top heading', (t) => {
  const dir = folder(t, { 'method.md': '# How the readout is made\n\nThe readout answers one question.\n' });
  assert.equal(getMethod(dir), 'The readout answers one question.\n');
});

test('the site\'s own readout folder loads', () => {
  assert.ok(Array.isArray(getAllIssues()));
  assert.match(getMethod(), /^The check answers one question\./);
});
