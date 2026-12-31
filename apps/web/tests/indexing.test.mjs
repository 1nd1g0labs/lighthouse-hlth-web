// Checks for what the site tells search engines: one address for every page.
// Run from apps/web:  node --test tests/indexing.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { resources } from '../lib/resources.ts';

const read = (file) => fs.readFileSync(path.join(process.cwd(), file), 'utf8');
const SITE = 'https://www.lighthousehlth.com';

/** Every source file of the site, as paths from apps/web. */
function sources(dir = '.') {
  const skip = new Set(['node_modules', '.next', 'tests', 'public', 'out']);
  return fs.readdirSync(path.join(process.cwd(), dir), { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return skip.has(entry.name) ? [] : sources(file);
    return /\.(ts|tsx|md|mdx)$/.test(entry.name) ? [file] : [];
  });
}

/** The pages the sitemap lists one by one, as paths. '' is the home page. */
function listedPaths() {
  const lines = [...read('app/sitemap.ts').matchAll(/url: `\$\{baseUrl\}(\/[a-z0-9-]+)`, lastModified/g)];
  return ['', ...lines.map((m) => m[1])];
}

test('the sitemap and the robots file give the www address', () => {
  assert.match(read('app/sitemap.ts'), /const baseUrl = 'https:\/\/www\.lighthousehlth\.com';/);
  assert.match(read('app/robots.ts'), /sitemap: 'https:\/\/www\.lighthousehlth\.com\/sitemap\.xml'/);
});

test('addresses in page metadata resolve against www', () => {
  assert.match(read('app/layout.tsx'), /metadataBase: new URL\('https:\/\/www\.lighthousehlth\.com'\)/);
});

test('no source file gives the bare domain as an address', () => {
  for (const file of sources()) {
    assert.doesNotMatch(read(file), /https?:\/\/lighthousehlth\.com/, `${file} names the bare domain`);
  }
});

test('the sitemap lists every resource on the home page', () => {
  const listed = listedPaths();
  for (const card of resources) {
    assert.ok(listed.includes(card.href), `${card.href} is on the home page but not in the sitemap`);
  }
});

test('every page the sitemap lists declares its own address on www', () => {
  const listed = listedPaths();
  assert.ok(listed.length >= 8, `only ${listed.length} pages found in the sitemap`);
  for (const p of listed) {
    const file = path.join('app', p, 'page.tsx');
    const src = read(file);
    const written = src.includes(`canonical: '${SITE}${p}'`);
    const built =
      /canonical: url\b/.test(src) &&
      src.includes(`SITE_URL = '${SITE}'`) &&
      src.includes('`${SITE_URL}' + p + '`');
    assert.ok(written || built, `${file} declares no canonical address of ${SITE}${p}`);
  }
});

test('the footer names the publisher with one plain link, and nothing else links there', () => {
  const footer = read('components/footer.tsx');
  assert.match(footer, /Published by/);
  assert.equal(footer.match(/href="https:\/\/onehealthcto\.com"/g)?.length, 1);
  for (const file of sources()) {
    if (file === path.join('components', 'footer.tsx')) continue;
    assert.doesNotMatch(read(file), /onehealthcto/i, `${file} mentions the publisher's site`);
  }
});
