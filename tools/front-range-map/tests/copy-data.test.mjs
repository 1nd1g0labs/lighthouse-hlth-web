import { test } from 'node:test';
import assert from 'node:assert/strict';
import { publicMapData } from '../copy-data.mjs';

const org = (over = {}) => ({
  id: 'example-clinic',
  name: 'Example Clinic',
  group: 'care delivery',
  category: 'Primary care',
  city: 'Denver',
  address: '1 Example Street, Denver, CO 80202',
  lat: 39.74,
  lon: -104.99,
  address_source: 'https://example.org/contact',
  place_kind: 'own',
  what: 'Primary care for adults',
  url: 'https://example.org',
  ...over,
});

const source = (over = {}) => ({
  generated: '2026-12-29',
  cities: { Denver: { lat: 39.7, lon: -104.9 } },
  orgs: [org(), org({ id: 'example-fund', name: 'Example Fund' })],
  edges: [
    { from: 'example-fund', to: 'example-clinic', relation: 'funds', source: 'https://example.org/a', evidence: 'opened' },
  ],
  events: [],
  hidden: [{ id: 'held-back', name: 'Held Back Group', reason: 'no city', note: '', url: '' }],
  ...over,
});

test('held-back entries and the rough city block never reach the site', () => {
  const out = publicMapData(source());
  assert.deepEqual(Object.keys(out), ['generated', 'orgs', 'edges', 'events']);
  assert.equal(JSON.stringify(out).includes('Held Back Group'), false);
});

test('an organization keeps only the fields the page shows', () => {
  const out = publicMapData(source({ orgs: [org({ leader: 'A Person', notes: 'private' })], edges: [] }));
  assert.deepEqual(Object.keys(out.orgs[0]), [
    'id', 'name', 'group', 'category', 'city', 'address', 'lat', 'lon',
    'address_source', 'place_kind', 'what', 'url',
  ]);
});

test('a relationship loses its working note and keeps its source', () => {
  const out = publicMapData(source());
  assert.deepEqual(out.edges, [
    { from: 'example-fund', to: 'example-clinic', relation: 'funds', source: 'https://example.org/a' },
  ]);
});

test('an organization that is also on the held-back list is refused', () => {
  const bad = source({ hidden: [{ id: 'example-clinic', name: 'Example Clinic', reason: 'no city' }] });
  assert.throws(() => publicMapData(bad), /held back/);
});

test('an organization without coordinates inside the map is refused by name', () => {
  assert.throws(() => publicMapData(source({ orgs: [org({ lat: null })] })), /Example Clinic.*lat/);
  assert.throws(() => publicMapData(source({ orgs: [org({ lon: -100 })] })), /Example Clinic.*outside/);
});

test('a missing name, city, address or description is refused', () => {
  for (const field of ['name', 'city', 'address', 'what']) {
    assert.throws(() => publicMapData(source({ orgs: [org({ [field]: '' })] })), new RegExp(field));
  }
});

test('two organizations with one id are refused', () => {
  assert.throws(() => publicMapData(source({ orgs: [org(), org()] })), /twice/);
});

test('a relationship to an organization that is not shown is refused', () => {
  const bad = source({ edges: [{ from: 'example-fund', to: 'held-back', relation: 'funds', source: 'https://example.org/a' }] });
  assert.throws(() => publicMapData(bad), /not shown/);
});

test('a relationship without a source page is refused', () => {
  const bad = source({ edges: [{ from: 'example-fund', to: 'example-clinic', relation: 'funds', source: '' }] });
  assert.throws(() => publicMapData(bad), /source/);
});

test('long dashes and double hyphens in public text are refused', () => {
  assert.throws(() => publicMapData(source({ orgs: [org({ what: 'Care \u2014 for adults' })] })), /dash/);
  assert.throws(() => publicMapData(source({ orgs: [org({ name: 'Example -- Clinic' })] })), /dash/);
});

test('a missing group falls to other, and a missing link stays empty', () => {
  const out = publicMapData(source({ orgs: [org({ group: undefined, url: '' })], edges: [] }));
  assert.equal(out.orgs[0].group, 'other');
  assert.equal(out.orgs[0].url, '');
});

test('a link that is not a web address is refused', () => {
  assert.throws(() => publicMapData(source({ orgs: [org({ url: 'javascript:alert(1)' })] })), /url/);
});

test('events pass through with their five fields', () => {
  const event = { title: 'Open house', url: 'https://example.org/e', event_date: '2027-02-01', where: 'Denver', org: 'example-clinic', extra: 1 };
  const out = publicMapData(source({ events: [event] }));
  assert.deepEqual(out.events, [
    { title: 'Open house', url: 'https://example.org/e', event_date: '2027-02-01', where: 'Denver', org: 'example-clinic' },
  ]);
});

test('a relationship that describes a person by role is refused', () => {
  for (const relation of ['officer sits on board', 'physician leader sits on board', 'executive director among leaders', 'staff on symposium panel']) {
    const edges = [{ from: 'example-fund', to: 'example-clinic', relation, source: 'https://example.org/a' }];
    assert.throws(() => publicMapData(source({ edges })), /describes a person/, relation);
  }
  for (const relation of ['funds Innovation Challenge', 'partners with', 'backs fund', 'administers', 'lists as partner']) {
    const edges = [{ from: 'example-fund', to: 'example-clinic', relation, source: 'https://example.org/a' }];
    assert.equal(publicMapData(source({ edges })).edges[0].relation, relation);
  }
});

test('a link to a leadership, staff, board, people or team page is refused wherever the page would show it', () => {
  for (const word of ['leadership', 'staff', 'board', 'people', 'team']) {
    const bad = `https://example.org/about/${word}-page`;
    assert.throws(() => publicMapData(source({ orgs: [org({ url: bad })], edges: [] })), /lands on a page about people/, word);
    assert.throws(() => publicMapData(source({ orgs: [org({ address_source: bad })], edges: [] })), /lands on a page about people/, word);
    const edges = [{ from: 'example-fund', to: 'example-clinic', relation: 'funds', source: bad }];
    assert.throws(() => publicMapData(source({ edges })), /lands on a page about people/, word);
  }
  const fine = publicMapData(source({ orgs: [org({ url: 'https://example.org/about', address_source: 'Public registry record, read 2026-12-29' })], edges: [] }));
  assert.equal(fine.orgs[0].url, 'https://example.org/about');
});

test('a card line with a price, an amount or any other figure is refused', () => {
  for (const what of ['Membership care from $75 per month', 'Fund with 100 million under management', 'Founded 1994']) {
    assert.throws(() => publicMapData(source({ orgs: [org({ what })], edges: [] })), /states a figure/, what);
  }
  assert.equal(publicMapData(source({ orgs: [org({ what: 'Nonprofit health plan' })], edges: [] })).orgs[0].what, 'Nonprofit health plan');
});
