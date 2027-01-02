import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { HEALTH_FIRST, scenarioItems, simulate } from '../lib/insurance/simulate.ts';
import { SOURCES } from '../lib/insurance/sources.ts';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const page = () => read('app/colorado-health-insurance/page.tsx');
const tool = () => read('components/insurance/plan-year-simulator.tsx');
const flat = (s) => s.replace(/\s+/g, ' ');

const PLAN = { premium: 400, deductible: 3000, coinsurancePct: 20, visitCopay: 0, oopMax: 8000 };
const JUNE = 5;

// --- the arithmetic ---------------------------------------------------------

test('under Health First Colorado terms the member pays nothing and the plan pays every visit', () => {
  const year = simulate(HEALTH_FIRST, scenarioItems('few', 150, 20000, JUNE), 0);
  assert.equal(year.months.length, 12);
  assert.equal(year.totals.patient, 0);
  assert.equal(year.totals.planPays, 600);
  assert.equal(year.deductibleMetMonth, null);
  assert.equal(year.oopMetMonth, null);
});

test('a large bill is paid in full up to the deductible, then at the coinsurance share', () => {
  const year = simulate(PLAN, [{ month: JUNE, kind: 'bill', amount: 20000 }], 0);
  assert.equal(year.totals.care, 6400); // 3000 + 20% of 17000
  assert.equal(year.totals.planPays, 13600);
  assert.equal(year.totals.premiums, 4800);
  assert.equal(year.totals.patient, 11200);
  assert.equal(year.deductibleMetMonth, JUNE);
  assert.equal(year.oopMetMonth, null);
  assert.deepEqual(year.totals.highestMonth, { index: JUNE, amount: 6800 });
});

test('the out-of-pocket maximum caps care for the rest of the year', () => {
  const items = [
    { month: JUNE, kind: 'bill', amount: 20000 },
    { month: 8, kind: 'visit', amount: 150 },
  ];
  const year = simulate({ ...PLAN, oopMax: 5000 }, items, 0);
  assert.equal(year.totals.care, 5000);
  assert.equal(year.oopMetMonth, JUNE);
  assert.equal(year.months[8].patientCare, 0);
  assert.equal(year.months[8].planPays, 150);
});

test('a visit with a copay costs the copay and leaves the deductible untouched', () => {
  const items = [
    { month: 1, kind: 'visit', amount: 150 },
    { month: 2, kind: 'bill', amount: 1000 },
  ];
  const year = simulate({ ...PLAN, deductible: 500, visitCopay: 30 }, items, 0);
  assert.equal(year.months[1].patientCare, 30);
  assert.equal(year.months[1].planPays, 120);
  assert.equal(year.months[2].patientCare, 600); // 500 + 20% of 500
  assert.equal(year.deductibleMetMonth, 2);
});

test('care before coverage starts is paid in full and counts toward nothing', () => {
  const items = [
    { month: 0, kind: 'bill', amount: 1000 },
    { month: 3, kind: 'bill', amount: 1000 },
  ];
  const year = simulate(PLAN, items, 1);
  assert.equal(year.months[0].premium, 0);
  assert.equal(year.months[0].patientCare, 1000);
  assert.equal(year.totals.uncovered, 1000);
  assert.equal(year.totals.premiums, 400 * 11);
  assert.equal(year.months[3].patientCare, 1000); // the January bill did not count toward the deductible
  assert.equal(year.deductibleMetMonth, null);
});

test('with no out-of-pocket maximum entered, nothing is capped', () => {
  const year = simulate({ ...PLAN, oopMax: null }, [{ month: JUNE, kind: 'bill', amount: 100000 }], 0);
  assert.equal(year.totals.care, 3000 + 0.2 * 97000);
  assert.equal(year.oopMetMonth, null);
});

test('the running total ends at the year total, and the three scenarios hold what they say', () => {
  const year = simulate(PLAN, scenarioItems('event', 150, 20000, JUNE), 0);
  assert.equal(year.months[11].cumulative, year.totals.patient);
  assert.equal(scenarioItems('few', 150, 20000, JUNE).length, 4);
  assert.equal(scenarioItems('monthly', 150, 20000, JUNE).length, 12);
  const event = scenarioItems('event', 150, 20000, JUNE);
  assert.deepEqual(event.filter((i) => i.kind === 'bill'), [{ month: JUNE, kind: 'bill', amount: 20000 }]);
  assert.equal(event.filter((i) => i.kind === 'visit').length, 4);
});

// --- sources ------------------------------------------------------------------

const HOSTS = [
  'https://connectforhealthco.com/',
  'https://www.healthfirstcolorado.gov/',
  'https://hcpf.colorado.gov/',
  'https://doi.colorado.gov/',
  'https://www.healthcare.gov/',
  'https://www.cms.gov/',
  'https://www.kff.org/',
];

test('every source is one of the named public sites', () => {
  assert.equal(Object.keys(SOURCES).length, 23);
  for (const [key, url] of Object.entries(SOURCES)) {
    assert.ok(HOSTS.some((h) => url.startsWith(h)), `${key}: ${url}`);
  }
});

test('every citation points at a listed source, and every listed source is cited', () => {
  const cited = new Set([...(page() + tool()).matchAll(/<Cite k="([^"]+)"/g)].map((m) => m[1]));
  for (const key of cited) assert.ok(key in SOURCES, `no source for ${key}`);
  for (const key of Object.keys(SOURCES)) assert.ok(cited.has(key), `${key} is listed but never cited`);
});

// --- the page -----------------------------------------------------------------

test('the page carries its date line, its disclaimer and its own address', () => {
  const src = page();
  assert.match(src, /<AsOf\b/);
  assert.match(src, /const AS_OF = 'January 1, 2027';/);
  assert.match(src, /after open enrollment closes on January 15, 2027/);
  assert.ok(flat(src).includes('General information, not insurance, legal or medical advice.'));
  assert.ok(src.includes("const SITE_URL = 'https://www.lighthousehlth.com';"));
  assert.ok(src.includes('`${SITE_URL}/colorado-health-insurance`'));
  assert.match(src, /canonical: url/);
});

test('the page links to the three resources it builds on, and to nothing that sells or collects', () => {
  const src = page() + tool();
  for (const href of ['/front-range-health-map', '/colorado-medicaid-directory', '/colorado-claims-data']) {
    assert.ok(src.includes(`href="${href}"`), href);
  }
  assert.doesNotMatch(src, /mailto:|\/contact|cal\.com|onehealthcto|<form\b|type="email"/i);
  assert.ok(!read('components/nav.tsx').includes('colorado-health-insurance'));
  assert.ok(!read('components/footer.tsx').includes('colorado-health-insurance'));
});

test('no billing code appears anywhere in the page, the tool or its data', () => {
  const src = page() + tool() + read('lib/insurance/simulate.ts') + read('lib/insurance/sources.ts');
  assert.doesNotMatch(src, /\b(CPT|HCPCS)\b|\b9\d{4}\b/);
});

// --- the tool -----------------------------------------------------------------

test('the tool says what it is and keeps what is typed in the browser', () => {
  const src = flat(tool());
  assert.ok(src.includes('General information, not insurance, legal or medical advice.'));
  assert.ok(src.includes('The simulator does arithmetic on the numbers shown. It does not recommend a plan.'));
  assert.ok(src.includes('Nothing you type here is saved or sent.'));
  assert.ok(src.includes('These amounts are examples to show the arithmetic. They are not prices.'));
  const code = tool() + read('lib/insurance/simulate.ts');
  assert.doesNotMatch(code, /\bfetch\(|localStorage|sessionStorage|document\.cookie|sendBeacon|useAnalytics|XMLHttpRequest/);
});

test('the tool shows numbers and labels, with no sentence that compares or advises', () => {
  const src = flat(tool()).replace('It does not recommend a plan.', '');
  assert.doesNotMatch(src, /\b(should|recommend\w*|better|cheaper|cheapest|best|would save|you save)\b/i);
});

test('the tool opens on Health First Colorado and names no insurer or plan product', () => {
  const src = tool();
  assert.match(src, /useState<PlanChoice>\('health-first'\)/);
  assert.doesNotMatch(src, /\b(Anthem|Kaiser|Cigna|UnitedHealth\w*|Aetna|Humana|Rocky Mountain Health|Denver Health|Select Health|Bronze|Silver|Gold|Platinum)\b/);
});

// --- the date line on every resource ---------------------------------------------

test('each resource page shows when it was last true and what will change it', () => {
  for (const path of [
    'app/colorado-health-insurance/page.tsx',
    'app/colorado-medicaid-directory/page.tsx',
    'app/front-range-health-map/page.tsx',
    'app/colorado-claims-data/page.tsx',
  ]) {
    assert.match(read(path), /<AsOf\b[^>]*\bnext=/s, path);
  }
  const asOf = read('components/as-of.tsx');
  assert.match(asOf, /As of \{asOf\}/);
  assert.match(asOf, /Next revision: \{next\}/);
});

test('the one page to print is a file on the site and the page links to it', () => {
  assert.ok(existsSync(new URL('../public/colorado-health-insurance-one-page.pdf', import.meta.url)));
  assert.ok(page().includes('href="/colorado-health-insurance-one-page.pdf"'));
});
