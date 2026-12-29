import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const read = (file) => fs.readFileSync(path.join(process.cwd(), file), 'utf8');

/** The site's own colours, from the shared design system. */
const colors = require(path.join(process.cwd(), '../../packages/ui/tailwind.config.js')).theme
  .extend.colors;

const PLAYBOOK = 'app/colorado-playbook/page.tsx';
const WHITE = '#FFFFFF';
const BONE = colors.bone;

/** "forest" or "critical-600" as a hex colour, or undefined when the design system has no such name. */
function hex(token) {
  if (token === 'white') return WHITE;
  const whole = colors[token];
  if (typeof whole === 'string') return whole;
  if (whole && typeof whole === 'object') return whole.DEFAULT;
  const cut = token.lastIndexOf('-');
  if (cut < 0) return undefined;
  const family = colors[token.slice(0, cut)];
  return family && typeof family === 'object' ? family[token.slice(cut + 1)] : undefined;
}

function luminance(value) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(value.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two hex colours. */
function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** Every quoted run of class names in a source file, template literals included. */
const classStrings = (source) =>
  [...source.matchAll(/["'`]([^"'`\n]*\b(?:text|bg|border|from|to)-[^"'`\n]*)["'`]/g)].map((m) => m[1]);

const SIZES = /^(xs|sm|base|lg|xl|\dxl|center|left|right|h\d|body(-\w+)?|\[.*)$/;

/** The colour names a run of class names asks for, as [kind, name] pairs. Opacity suffixes are dropped. */
function colourTokens(classes) {
  const out = [];
  for (const word of classes.split(/\s+/)) {
    // What an element looks like under the pointer is not what a reader first sees.
    if (/^(group-)?(hover|focus|active):/.test(word)) continue;
    const m = word.match(/^(?:[a-z-]+:)*(text|bg|from|to|border(?:-[trbl])?)-([a-z][a-z0-9-]*?)(?:\/\d+)?$/);
    if (!m) continue;
    const [, kind, name] = m;
    if (kind === 'text' && SIZES.test(name)) continue;
    if (kind === 'bg' && /^gradient-/.test(name)) continue;
    if (/^(br|bl|tr|tl|r|l|t|b)$/.test(name) && (kind === 'to' || kind === 'from')) continue;
    if (kind.startsWith('border') && /^[trblxy](-\d+)?$/.test(name)) continue; // a width, not a colour
    out.push([kind, name]);
  }
  return out;
}

test('every colour the Colorado Playbook page asks for is one the design system has', () => {
  const missing = new Set();
  for (const classes of classStrings(read(PLAYBOOK))) {
    for (const [kind, name] of colourTokens(classes)) {
      if (hex(name) === undefined) missing.add(`${kind}-${name}`);
    }
  }
  assert.deepEqual([...missing], []);
});

test('white text on the Colorado Playbook page sits on a dark background', () => {
  const source = read(PLAYBOOK);
  const isWhite = (classes) => /(^|\s)text-white(\s|$)/.test(classes);
  const backgroundsOf = (classes) => colourTokens(classes).filter(([kind]) => ['bg', 'from', 'to'].includes(kind));

  // A band of the page that sets white text must name the dark colour it sits on.
  const bands = [...source.matchAll(/<section className="([^"]+)"/g)].map((m) => m[1]).filter(isWhite);
  assert.ok(bands.length >= 2, 'the page has its two dark bands');
  for (const classes of bands) {
    assert.ok(backgroundsOf(classes).length > 0, `no background named beside text-white: "${classes}"`);
  }

  // Wherever white text and a background are named together, the pair must be readable.
  for (const classes of classStrings(source).filter(isWhite)) {
    for (const [kind, name] of backgroundsOf(classes)) {
      const value = hex(name);
      assert.ok(value, `${kind}-${name} is not a colour the design system has`);
      assert.ok(
        contrast(WHITE, value) >= 4.5,
        `white on ${kind}-${name} is ${contrast(WHITE, value).toFixed(2)} to 1`
      );
    }
  }
});

test('dark text on the Colorado Playbook page reads on both white and bone', () => {
  const weak = new Set();
  for (const classes of classStrings(read(PLAYBOOK))) {
    const tokens = colourTokens(classes);
    // A button names its own background, so its text is judged against that.
    const own = tokens.find(([kind]) => kind === 'bg');
    for (const [kind, name] of tokens) {
      if (kind !== 'text' || name === 'white') continue;
      const value = hex(name);
      if (!value) continue; // reported by the first test
      const surfaces = own ? [hex(own[1])] : [WHITE, BONE];
      for (const surface of surfaces) {
        if (contrast(value, surface) < 4.5) {
          weak.add(`text-${name} on ${surface} is ${contrast(value, surface).toFixed(2)} to 1`);
        }
      }
    }
  }
  assert.deepEqual([...weak], []);
});
