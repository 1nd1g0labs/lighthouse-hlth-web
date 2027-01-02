import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { downloadText, longDate, problems } from '../lib/claims-data/guide.ts';

const read = (file) => fs.readFileSync(path.join(process.cwd(), file), 'utf8');
const guide = () => JSON.parse(read('lib/claims-data/guide.json'));
const PAGE = 'app/colorado-claims-data/page.tsx';

const TOOL_PAGES = 'https://civhc.org/public-data/';
const METHOD_FILES = 'https://e1.nmcdn.io/assets/civhc/';

/** The guide with one change made to its first tool. */
function withFirstTool(change) {
  const copy = guide();
  change(copy.tools[0]);
  return copy;
}

test('the guide lists sixteen tools, each with every provenance field', () => {
  const { tools } = guide();
  assert.equal(tools.length, 16);
  assert.equal(new Set(tools.map((t) => t.id)).size, 16);
  assert.deepEqual(problems(guide()), []);
});

test('a tool with no source, no read date or no description is refused', () => {
  const broken = [
    withFirstTool((t) => delete t.source),
    withFirstTool((t) => (t.read_on = '2027-13-40')),
    withFirstTool((t) => (t.read_on = '')),
    withFirstTool((t) => (t.answers = '  ')),
    withFirstTool((t) => (t.rests_on = '')),
    withFirstTool((t) => (t.method = { kind: 'document' })),
    withFirstTool((t) => (t.method = { kind: 'none' })),
    withFirstTool((t) => (t.download = 'ask nicely')),
  ];
  for (const copy of broken) {
    const found = problems(copy);
    assert.equal(found.length > 0, true, JSON.stringify(copy.tools[0]));
    assert.match(found.join(' '), new RegExp(copy.tools[0].id));
  }
});

test("every address is on the publisher's own site or its file host", () => {
  const { tools, database, publisher } = guide();
  for (const tool of tools) {
    assert.equal(tool.url.startsWith(TOOL_PAGES), true, tool.url);
    assert.equal(tool.source.startsWith(TOOL_PAGES), true, tool.source);
    if (tool.method.kind === 'document') assert.equal(tool.method.url.startsWith(METHOD_FILES), true, tool.method.url);
    else assert.equal('url' in tool.method, false, `${tool.id} has a method address without a document`);
  }
  assert.equal(publisher.url.startsWith('https://civhc.org/'), true);
  for (const line of [database.claim, ...database.missing]) {
    assert.equal(line.source.startsWith('https://civhc.org/'), true, line.source);
  }
  const elsewhere = withFirstTool((t) => (t.url = 'https://example.org/tool'));
  assert.match(problems(elsewhere).join(' '), new RegExp(elsewhere.tools[0].id));
  const strangeMethod = withFirstTool((t) => (t.method = { kind: 'document', url: 'https://example.org/m.pdf' }));
  assert.match(problems(strangeMethod).join(' '), new RegExp(strangeMethod.tools[0].id));
});

test('nothing links to a request form', () => {
  for (const source of [read('lib/claims-data/guide.json'), read(PAGE)]) {
    assert.doesNotMatch(source, /data-download-request|docs\.google\.com|forms\.gle/);
  }
});

test("no text field carries a figure from the publisher's tools", () => {
  const { tools, database } = guide();
  const texts = [
    ...tools.flatMap((t) => [t.answers, t.rests_on, t.method.note ?? '', t.download_note ?? '']),
    database.claim.text,
    ...database.missing.map((m) => m.text),
  ];
  for (const text of texts) assert.doesNotMatch(text, /[%$]|\b\d{1,3}(,\d{3})+\b|\bmillion\b|\bbillion\b/i, text);
});

test('a year in what a tool rests on is marked as what the page states', () => {
  for (const tool of guide().tools) {
    if (/\b(19|20)\d\d\b/.test(tool.rests_on)) {
      assert.match(tool.rests_on, /as the page states|the page (says|said|describes|reports)/i, tool.id);
    }
  }
});

test('the page shows the source and the read date on every entry', () => {
  const page = read(PAGE);
  assert.match(page, /guide\.tools\.map\(/);
  assert.match(page, />\s*Source\s*</);
  assert.match(page, /Read on \{longDate\(tool\.read_on\)\}/);
  assert.equal(longDate('2027-01-01'), 'January 1, 2027');
});

test('the page says who holds the data and refuses to build with a broken entry', () => {
  const page = read(PAGE).replace(/\s+/g, ' ');
  assert.match(
    page,
    /Lighthouse HLTH does not hold, license or publish this data, and is not affiliated with or endorsed by CIVHC\./,
  );
  assert.match(page, /problems\(guide\)/);
  assert.match(page, /throw new Error\(/);
});

test('the two sentences that are our reading are marked as ours', () => {
  const page = read(PAGE).replace(/\s+/g, ' ');
  assert.match(page, /whether the patient got better/);
  assert.match(page, /leaves no claim at all/);
  assert.match(page, /our reading of the source, not the publisher(&apos;|')s statement/);
});

test('the read date is not offered as a statement that a tool is current', () => {
  const page = read(PAGE).replace(/\s+/g, ' ');
  assert.match(page, /The read date says when we looked\. It does not say the tool is current\./);
});

test('the page declares its own address, is in the menu and stays out of the footer', () => {
  const page = read(PAGE);
  assert.match(page, /const SITE_URL = 'https:\/\/www\.lighthousehlth\.com';/);
  assert.match(page, /`\$\{SITE_URL\}\/colorado-claims-data`/);
  assert.match(page, /canonical: url/);
  assert.match(read('components/nav.tsx'), /href: '\/colorado-claims-data', label: 'Claims Data Guide'/);
  assert.doesNotMatch(read('components/footer.tsx'), /colorado-claims-data/);
});

test('a download is described in one of three fixed ways', () => {
  assert.equal(downloadText({ download: 'request-form' }), "By request form on the publisher's site.");
  assert.equal(downloadText({ download: 'none' }), "None offered on the tool's page.");
  assert.equal(downloadText({ download: 'files' }), "Files linked on the tool's page.");
  assert.equal(
    downloadText({ download: 'files', download_note: 'the reports' }),
    "Files linked on the tool's page (the reports).",
  );
});
