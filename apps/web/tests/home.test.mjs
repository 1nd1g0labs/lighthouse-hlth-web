import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

import { cardSpan, resources } from '../lib/resources.ts';
import { FIRST_READOUT } from '../lib/readouts.ts';
import * as methodFigure from '../lib/method-diagram.ts';

const APP = path.join(process.cwd(), 'app');
const read = (file) => fs.readFileSync(path.join(process.cwd(), file), 'utf8');
const sha256 = (text) => crypto.createHash('sha256').update(text).digest('hex');

/** Does an internal link lead somewhere? Anchors must match an id on the home page. */
function resolves(href) {
  const [route, anchor] = href.split('#');
  const page = path.join(APP, route, 'page.tsx');
  if (!fs.existsSync(page)) return false;
  return anchor ? fs.readFileSync(page, 'utf8').includes(`id="${anchor}"`) : true;
}

const internalLinks = (source) =>
  [...source.matchAll(/href[=:]\s*["'{]+(\/[^"'}]*)/g)].map((m) => m[1]);

test('the home page lists six resources, the readout first and CliniCarbon beside it', () => {
  assert.deepEqual(
    resources.map((r) => r.slug),
    [
      'colorado-medicaid-directory',
      'clinicarbon',
      'front-range-health-map',
      'colorado-claims-data',
      'colorado-health-insurance',
      'vital-signs',
    ],
  );
});

test('the menu and the sitemap carry the map', () => {
  assert.match(read('components/nav.tsx'), /href: '\/front-range-health-map'/);
  assert.match(read('app/sitemap.ts'), /\/front-range-health-map`/);
});

test('resource cards sit in rows of two, or two then three, so none is left alone on a row', () => {
  const spans = (count) => Array.from({ length: count }, (_, i) => cardSpan(i, count));
  assert.deepEqual(spans(4), ['half', 'half', 'half', 'half']);
  assert.deepEqual(spans(5), ['half', 'half', 'third', 'third', 'thirdLast']);
  assert.deepEqual(spans(6), ['half', 'half', 'half', 'half', 'half', 'half']);
  assert.deepEqual(spans(3), ['third', 'third', 'thirdLast']);
  const home = read('app/page.tsx');
  assert.match(home, /grid auto-rows-fr gap-6 md:grid-cols-2 lg:grid-cols-6"/);
  assert.match(home, /half: 'lg:col-span-3'/);
  assert.match(home, /third: 'lg:col-span-2'/);
  assert.match(home, /thirdLast: 'md:col-span-2 lg:col-span-2'/);
  assert.match(home, /cardSpan\(index, resources\.length\)/);
});

/** Every .tsx file that makes up a card's target page, as [name, source] pairs. */
function pageSources(href) {
  const folder = path.join(APP, href);
  return fs
    .readdirSync(folder, { recursive: true })
    .map(String)
    .filter((file) => file.endsWith('.tsx'))
    .map((file) => [path.join('app', href, file), fs.readFileSync(path.join(folder, file), 'utf8')]);
}

test('no resource card leads to a page with a button that goes nowhere', () => {
  for (const r of resources) {
    for (const [file, source] of pageSources(r.href)) {
      assert.ok(!source.includes('href="#"'), `${file} has a link that leads nowhere`);
    }
  }
});

test('every resource is described the same way, so none outranks another', () => {
  const fields = ['slug', 'title', 'kind', 'blurb', 'href', 'linkLabel'];
  for (const r of resources) {
    assert.deepEqual(Object.keys(r).sort(), [...fields].sort(), r.slug);
    for (const f of fields) {
      assert.equal(typeof r[f], 'string', `${r.slug}.${f}`);
      assert.ok(r[f].trim().length > 0, `${r.slug}.${f} is empty`);
    }
  }
});

test('every resource card leads to a page that exists', () => {
  for (const r of resources) assert.ok(resolves(r.href), `${r.slug} links to ${r.href}`);
});

test('resource wording uses no long dashes and no double hyphens', () => {
  for (const r of resources) {
    const text = [r.title, r.kind, r.blurb, r.linkLabel].join(' ');
    assert.doesNotMatch(text, /\u2014|\u2013|--/, r.slug);
  }
});

test('the CliniCarbon card gives the lowest price its own page shows, and says it is the lowest', () => {
  const card = resources.find((r) => r.slug === 'clinicarbon');
  const page = read('app/carbon/page.tsx');
  const shown = [...page.matchAll(/text-4xl[^>]*>\$([0-9,]+)</g)].map((m) => Number(m[1].split(',').join('')));
  assert.ok(shown.length > 1, 'expected the page to show more than one price');
  const lowest = `$${Math.min(...shown).toLocaleString('en-US')}`;
  assert.deepEqual(card.kind.match(/\$[0-9,]+/g), [lowest]);
  assert.ok(card.kind.includes(`From ${lowest} a year`), card.kind);
});

test('the count on the CliniCarbon card is the one its own page gives', () => {
  const card = resources.find((r) => r.slug === 'clinicarbon');
  const [count] = card.blurb.match(/[0-9,]{4,}/);
  assert.ok(read('app/carbon/page.tsx').includes(count), `${count} is not on the CliniCarbon page`);
});

test('what the Vital Signs card says can be found on the audit page', () => {
  const card = resources.find((r) => r.slug === 'vital-signs');
  const sources = pageSources(card.href).map(([, source]) => source).join('\n');
  assert.match(card.blurb, /six-step/);
  assert.equal(new Set(sources.match(/eyebrow="Step [0-9][0-9]"/g)).size, 6);
  assert.match(card.blurb, /five dimensions/);
  assert.match(sources, /five dimensions/);
  assert.doesNotMatch(card.blurb, /evidence/i);
});

test('the line shown before the first readout has one home', () => {
  assert.equal(FIRST_READOUT, 'The first check covers January 2027.');
  const page = read('app/colorado-medicaid-directory/page.tsx');
  assert.doesNotMatch(page, /const FIRST_READOUT/);
});

test('every menu and footer link leads somewhere', () => {
  for (const file of ['components/nav.tsx', 'components/footer.tsx']) {
    const links = internalLinks(read(file));
    assert.ok(links.length > 0, `${file} has links`);
    for (const href of links) assert.ok(resolves(href), `${file}: ${href} leads nowhere`);
  }
});

test('the menu lists every resource on the home page, in the same order, under one button', () => {
  const nav = read('components/nav.tsx');
  const block = nav.slice(nav.indexOf('const resourceLinks = ['), nav.indexOf('];', nav.indexOf('const resourceLinks = [')));
  const listed = [...block.matchAll(/href: '([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(listed, resources.map((r) => r.href));
  assert.match(nav, /aria-expanded=\{resourcesOpen\}/);
  assert.match(nav, />\s*Resources\s*</);
  // phones get the same list
  assert.equal([...nav.matchAll(/resourceLinks\.map\(/g)].length, 2);
});

test('the menu carries the readout and CliniCarbon side by side', () => {
  const nav = read('components/nav.tsx');
  assert.match(nav, /href: '\/colorado-medicaid-directory'/);
  assert.match(nav, /href: '\/carbon'/);
});

test('the menu names the readout by its subject, the Medicaid directory', () => {
  const m = read('components/nav.tsx').match(/href: '\/colorado-medicaid-directory', label: '([^']+)'/);
  assert.ok(m, 'the menu has no entry for the readout');
  assert.match(m[1], /Medicaid Directory/);
  assert.notEqual(m[1], 'Medicaid Readout');
});

test('the resource goes by one public name, Colorado Medicaid Directory Check', () => {
  const card = resources.find((r) => r.slug === 'colorado-medicaid-directory');
  assert.equal(card.title, 'Colorado Medicaid Directory Check');
  const page = read('app/colorado-medicaid-directory/page.tsx');
  assert.match(page, /const TITLE = 'Colorado Medicaid Directory Check';/);
  assert.match(page, /A monthly check of Colorado's public Medicaid provider search/);
  assert.match(read('lib/method-diagram.ts'), /How the Colorado Medicaid Directory Check is made, step by step\./);
  assert.match(read('components/footer.tsx'), /Medicaid Directory Check/);
  assert.match(read('app/colorado-medicaid-directory/[month]/page.tsx'), /Medicaid Directory Check/);
  assert.match(
    read('../../tools/medicaid-readout/drafts/readout-template.mdx'),
    /^title: "Colorado Medicaid Directory Check: MONTH YEAR"$/m,
  );
  for (const file of [
    'app/colorado-medicaid-directory/page.tsx',
    'app/colorado-medicaid-directory/[month]/page.tsx',
    'components/footer.tsx',
    'components/nav.tsx',
    'lib/method-diagram.ts',
    'lib/readouts.ts',
    'lib/resources.ts',
    'content/readouts/colorado-medicaid-directory/method.md',
    '../../tools/medicaid-readout/drafts/readout-template.mdx',
  ]) {
    assert.doesNotMatch(read(file), /directory readout/i, `${file} still carries the old name`);
  }
});

test('a visitor reads "check" for each month, and the old word nowhere', () => {
  const OLD = /readout/i;
  assert.doesNotMatch(read('content/readouts/colorado-medicaid-directory/method.md'), OLD);
  assert.doesNotMatch(read('components/footer.tsx'), OLD);
  assert.doesNotMatch(read('components/nav.tsx'), OLD);
  assert.doesNotMatch(FIRST_READOUT, OLD);
  assert.doesNotMatch(JSON.stringify({ ...methodFigure }), OLD);
  for (const card of resources) {
    for (const words of [card.title, card.kind, card.blurb, card.linkLabel]) {
      assert.doesNotMatch(words, OLD, `the ${card.slug} card still says "${words}"`);
    }
  }
  // Page files keep the word in code names. What a visitor reads must not carry it.
  const SHOWN = /Latest readout|Earlier readouts|All readouts|How the readout|Readout pages|\} readout|monthly readout|readout page/i;
  assert.doesNotMatch(read('app/colorado-medicaid-directory/page.tsx'), SHOWN);
  assert.doesNotMatch(read('app/colorado-medicaid-directory/[month]/page.tsx'), SHOWN);
  assert.doesNotMatch(read('../../tools/medicaid-readout/drafts/readout-template.mdx'), SHOWN);
  const page = read('app/colorado-medicaid-directory/page.tsx');
  assert.match(page, /Latest check/);
  assert.match(page, /Earlier checks/);
  assert.match(page, /How the check is made/);
});

test('the hero names its three questions in the terms the sector uses, in the same order', () => {
  const home = read('app/page.tsx');
  const axes = [...home.matchAll(/term: '([^']+)',\s*plain: '([^']+)'/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(axes, [
    ['Access', 'Care that is easier to get.'],
    ['Administrative burden', 'Care that is easier to give.'],
    ['Total cost of care', 'Care that costs less to get and to give.'],
  ]);
  // The paragraph above them still asks three questions, so three terms and no more.
  assert.match(home, /three questions/);
  assert.match(home, /AXES\.map/);
});

test('the home page has one headline and sells nothing itself', () => {
  const home = read('app/page.tsx');
  assert.equal((home.match(/<h1/g) || []).length, 1);
  assert.match(home, /Care should be easier to get and easier to give\./);
  assert.doesNotMatch(home, /lemonsqueezy/i);
});

test('the home page describes itself, with nothing about past work elsewhere', () => {
  const m = read('app/page.tsx').match(/description:\s*'([^']+)'/);
  assert.ok(m, 'the home page has no description of its own');
  assert.match(m[1], /^A technical reference for healthcare organizations in the United States\./);
  assert.doesNotMatch(m[1], /deployments|100\+|hospitals|\bEU\b|Canada|previously|team behind/i);
  assert.doesNotMatch(m[1], /\u2014|\u2013|--/);
});

test('the origin paragraph on the home page is unchanged, word for word', () => {
  const m = read('app/page.tsx').match(/Trusted roots<\/p>\s*<p[^>]*>\s*([^<]+?)\s*<\/p>/);
  assert.ok(m, 'origin paragraph not found');
  assert.equal(sha256(m[1]), 'c08522912abbe18ef9af7ae72df7f68e345cf74298f72b1995fba7b9e4280f09');
});

test('the founder line in the footer is unchanged, word for word', () => {
  const line = read('components/footer.tsx').split('\n')[14].trim();
  assert.equal(sha256(line), '8c3a790c2fa583a2133294da29baeef31473b99133b0e020e84d7432585a1824');
});
