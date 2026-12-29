import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

import { resources } from '../lib/resources.ts';
import { FIRST_READOUT } from '../lib/readouts.ts';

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

test('the home page lists four resources, the readout first and CliniCarbon beside it', () => {
  assert.deepEqual(
    resources.map((r) => r.slug),
    ['colorado-medicaid-directory', 'clinicarbon', 'vital-signs', 'colorado-playbook'],
  );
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

test('the price on the CliniCarbon card is the one its own page shows', () => {
  const card = resources.find((r) => r.slug === 'clinicarbon');
  assert.match(card.kind, /\$750/);
  assert.match(read('app/carbon/page.tsx'), /\$750/);
});

test('the line shown before the first readout has one home', () => {
  assert.equal(FIRST_READOUT, 'The first readout covers January 2027.');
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

test('the menu carries the readout and CliniCarbon side by side', () => {
  const nav = read('components/nav.tsx');
  assert.match(nav, /href: '\/colorado-medicaid-directory'/);
  assert.match(nav, /href: '\/carbon'/);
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
