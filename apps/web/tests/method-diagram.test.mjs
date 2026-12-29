import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { ACTORS, STEPS, PUBLISHED, HELD, LIMITS, LABELS } from '../lib/method-diagram.ts';

const read = (file) => fs.readFileSync(path.join(process.cwd(), file), 'utf8');
const method = read('content/readouts/colorado-medicaid-directory/method.md');

/** Every piece of the figure that carries words and the method sentence it rests on. */
function claims() {
  const out = [];
  for (const step of STEPS) {
    out.push({ where: `step ${step.n}`, sources: step.sources });
    for (const branch of step.branches ?? []) out.push({ where: `step ${step.n}: ${branch.when}`, sources: [branch.source] });
    for (const gate of step.gates ?? []) out.push({ where: `step ${step.n}: ${gate.question}`, sources: [gate.source] });
  }
  for (const item of [...HELD, ...LIMITS]) out.push({ where: item.text, sources: [item.source] });
  out.push({ where: 'published block', sources: PUBLISHED.sources });
  return out;
}

/** All the words a reader sees in the figure. */
function visibleText() {
  const parts = Object.values(ACTORS).flatMap((actor) => [actor.name, actor.role]);
  for (const step of STEPS) {
    parts.push(step.title, step.detail, step.reply ?? '', step.aside ?? '');
    for (const branch of step.branches ?? []) parts.push(branch.when, branch.then);
    for (const gate of step.gates ?? []) parts.push(gate.question, gate.counts);
  }
  parts.push(PUBLISHED.title, PUBLISHED.rule, PUBLISHED.range, ...PUBLISHED.lines, ...Object.values(LABELS));
  for (const item of [...HELD, ...LIMITS]) parts.push(item.text);
  return parts.filter(Boolean);
}

test('every part of the figure rests on a sentence the method still says', () => {
  for (const { where, sources } of claims()) {
    assert.ok(sources.length > 0, `${where} names no sentence of the method`);
    for (const source of sources) {
      assert.ok(method.includes(source), `${where}: the method does not say "${source}"`);
    }
  }
});

test('the figure asks the three questions in the method\'s own words, in order', () => {
  const asked = [...method.matchAll(/^(\d)\. (.+\?)$/gm)].map((m) => m[2]);
  assert.equal(asked.length, 5, 'the method lists five questions');
  const gates = STEPS.flatMap((step) => step.gates ?? []).map((gate) => gate.question);
  assert.deepEqual(gates, asked.slice(0, 3));
});

test('the published lines in the figure are the method\'s four lines, in order', () => {
  const section = method.split('## What each line means')[1].split('\n## ')[0];
  const lines = [...section.matchAll(/^- \*\*(.+?)\.\*\*/gm)].map((m) => m[1]);
  assert.equal(lines.length, 4);
  assert.deepEqual(PUBLISHED.lines, lines);
});

test('every number in the figure is a number the method gives', () => {
  const methodNumbers = new Set(method.match(/\d+/g));
  for (const text of visibleText()) {
    for (const number of text.match(/\d+/g) ?? []) {
      assert.ok(methodNumbers.has(number), `"${text}" gives ${number}, which the method does not`);
    }
  }
});

test('the steps run 1 to 6 and each names who acts on whom', () => {
  assert.deepEqual(STEPS.map((step) => step.n), [1, 2, 3, 4, 5, 6]);
  for (const step of STEPS) {
    assert.ok(ACTORS[step.from], `step ${step.n} starts from an actor the figure does not have`);
    assert.ok(ACTORS[step.to], `step ${step.n} goes to an actor the figure does not have`);
  }
  assert.deepEqual(Object.keys(ACTORS), ['state', 'lighthouse', 'office']);
});

test('the figure promises nothing the readout does not do', () => {
  for (const text of visibleText()) {
    assert.doesNotMatch(text, /guarantee|verified|certif|ensure|always accurate|up to date directory|fresh/i, text);
    assert.doesNotMatch(text, /\u2014|\u2013|--/, `long dash in "${text}"`);
  }
});

test('a shared copy of the figure carries its own limits', () => {
  assert.ok(LIMITS.length >= 2);
  assert.ok(LIMITS.some((item) => /not the whole directory/.test(item.text)));
  assert.ok(HELD.some((item) => /Nobody picks the office/.test(item.text)));
});

test('the readout page shows the figure above the full method, and keeps the method', () => {
  const page = read('app/colorado-medicaid-directory/page.tsx');
  const figure = page.indexOf('<MethodDiagram');
  const text = page.indexOf('<Markdown nested>{method}</Markdown>');
  assert.ok(figure > 0, 'the page does not show the figure');
  assert.ok(text > figure, 'the full method text must stay, below the figure');
});

test('the figure component draws every part of the content', () => {
  const component = read('components/method-diagram.tsx');
  for (const name of ['ACTORS', 'STEPS', 'PUBLISHED', 'HELD', 'LIMITS', 'LABELS']) {
    assert.match(component, new RegExp(`\\b${name}\\b`), `the component never uses ${name}`);
  }
  for (const field of ['title', 'detail', 'reply', 'aside', 'when', 'then', 'question', 'counts']) {
    assert.match(component, new RegExp(`\\.${field}\\b`), `the component never draws .${field}`);
  }
  assert.doesNotMatch(component, /'use client'/, 'the figure needs no script to be read');
});
