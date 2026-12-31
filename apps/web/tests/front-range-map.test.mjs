import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  GROUPS,
  OTHER_GROUP,
  addressSourceLabel,
  cityWindow,
  formatCoordinates,
  groupOf,
  placeGroup,
  relationsFor,
  sortedEvents,
  spreadBoxes,
  spreadMarkers,
  toCities,
  toPlaces,
} from '../lib/front-range/map.ts';
import { elevationAt, rampColor, toWorld, worldSize } from '../lib/front-range/terrain.ts';
import { publicMapData } from '../../../tools/front-range-map/copy-data.mjs';

const read = (file) => fs.readFileSync(path.join(process.cwd(), file), 'utf8');
const DATA_FILE = 'lib/front-range/map-data.json';
const hasData = fs.existsSync(path.join(process.cwd(), DATA_FILE));
const meta = JSON.parse(read('lib/front-range/terrain-meta.json'));

const org = (id, over = {}) => ({
  id,
  name: id,
  group: 'care delivery',
  category: 'Primary care',
  city: 'Denver',
  address: '1 Example Street',
  lat: 39.74,
  lon: -104.99,
  address_source: 'https://example.org',
  place_kind: 'own',
  what: 'Example',
  url: 'https://example.org',
  ...over,
});

test('organizations at the same coordinates share one place, named in order', () => {
  const places = toPlaces([
    org('b-clinic'),
    org('a-clinic'),
    org('c-lab', { lat: 39.8, group: 'health data' }),
  ]);
  assert.equal(places.length, 2);
  const shared = places.find((p) => p.orgs.length === 2);
  assert.deepEqual(shared.orgs.map((o) => o.id), ['a-clinic', 'b-clinic']);
  assert.equal(shared.id, 'place-a-clinic');
  assert.equal(shared.address, '1 Example Street');
});

test('a shared place with two different addresses shows each address, not one', () => {
  const [place] = toPlaces([org('a'), org('b', { address: '2 Example Street' })]);
  assert.equal(place.address, null);
});

test('a city is counted by organizations and placed at their middle', () => {
  const places = toPlaces([
    org('a', { lat: 39.7, lon: -105.0 }),
    org('b', { lat: 39.7, lon: -105.0 }),
    org('c', { lat: 39.76, lon: -104.94 }),
    org('d', { city: 'Boulder', lat: 40.0, lon: -105.27 }),
  ]);
  const cities = toCities(places);
  assert.deepEqual(cities.map((c) => [c.name, c.count]), [['Denver', 3], ['Boulder', 1]]);
  assert.ok(Math.abs(cities[0].lat - 39.72) < 1e-9);
  assert.ok(Math.abs(cities[0].lon - -104.98) < 1e-9);
  assert.equal(cities[0].placeIds.length, 2);
});

test('every group has its own marker shape, so color is never the only difference', () => {
  const shapes = [...GROUPS, OTHER_GROUP].map((g) => g.shape);
  assert.equal(new Set(shapes).size, shapes.length);
  assert.equal(groupOf(org('a', { group: 'health data' })).label, 'Health data');
  assert.equal(groupOf(org('a', { group: 'something new' })), OTHER_GROUP);
});

test('a place takes a group marker only when everyone there shares the group', () => {
  const [same] = toPlaces([org('a'), org('b')]);
  const [mixed] = toPlaces([org('a'), org('b', { group: 'health data' })]);
  assert.equal(placeGroup(same).id, 'care delivery');
  assert.equal(placeGroup(mixed), null);
});

test('relationships are listed from both ends, each with its source', () => {
  const data = {
    orgs: [org('fund'), org('clinic')],
    edges: [{ from: 'fund', to: 'clinic', relation: 'funds', source: 'https://example.org/a' }],
  };
  assert.deepEqual(relationsFor('fund', data), [
    { other: data.orgs[1], relation: 'funds', source: 'https://example.org/a', outward: true },
  ]);
  assert.deepEqual(relationsFor('clinic', data), [
    { other: data.orgs[0], relation: 'funds', source: 'https://example.org/a', outward: false },
  ]);
  assert.deepEqual(relationsFor('nobody', data), []);
});

test('coordinates are written the way a map tool accepts them', () => {
  assert.equal(formatCoordinates(39.745128, -104.8372), '39.74513, -104.83720');
});

test('a city view is never tighter than 8 km and always holds its places', () => {
  const places = toPlaces([org('a'), org('b', { lat: 39.9, lon: -104.8 })]);
  const [city] = toCities(places);
  const one = cityWindow(toCities(toPlaces([org('a')]))[0], toPlaces([org('a')]), 1.5);
  assert.ok(one.heightKm >= 8 && Math.abs(one.widthKm / one.heightKm - 1.5) < 1e-9);
  const two = cityWindow(city, places, 1);
  for (const p of places) {
    assert.ok(p.lat > two.south && p.lat < two.north && p.lon > two.west && p.lon < two.east);
  }
});

test('city labels that would overlap are moved apart up and down, and the rest stay put', () => {
  const boxes = [
    { x: 100, y: 100, w: 120, h: 40 },
    { x: 110, y: 110, w: 100, h: 30 },
    { x: 400, y: 100, w: 80, h: 30 },
  ];
  const out = spreadBoxes(boxes, 4);
  const at = (i) => ({ ...boxes[i], ...out[i] });
  const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  assert.equal(overlap(at(0), at(1)), false);
  assert.equal(out[0].x, 100);
  assert.equal(out[1].x, 110);
  assert.ok(Math.abs(out[0].y - 100) < 30 && Math.abs(out[1].y - 110) < 30);
  assert.deepEqual(out[2], { x: 400, y: 100 });
  assert.deepEqual(spreadBoxes(boxes, 4), out);
  const four = Array.from({ length: 4 }, () => ({ x: 50, y: 50, w: 90, h: 30 }));
  const stacked = spreadBoxes(four, 4);
  for (let i = 0; i < 4; i++) {
    for (let j = i + 1; j < 4; j++) assert.equal(overlap({ ...four[i], ...stacked[i] }, { ...four[j], ...stacked[j] }), false);
  }
});

test('city labels that are moved apart keep their order from north to south', () => {
  // A tall label in the middle of three, all within a few pixels: the crowd around Denver.
  const boxes = [
    { x: 200, y: 108, w: 150, h: 30 },
    { x: 196, y: 100, w: 110, h: 46 },
    { x: 204, y: 96, w: 100, h: 40 },
    { x: 198, y: 118, w: 120, h: 30 },
  ];
  const out = spreadBoxes(boxes, 4);
  const middle = (i) => out[i].y + boxes[i].h / 2;
  const before = [0, 1, 2, 3].sort((a, b) => boxes[a].y + boxes[a].h / 2 - (boxes[b].y + boxes[b].h / 2));
  const after = [0, 1, 2, 3].sort((a, b) => middle(a) - middle(b));
  assert.deepEqual(after, before);
});

test('markers that would sit on top of each other are moved apart, and the rest stay put', () => {
  const crowded = [{ x: 100, y: 100 }, { x: 100, y: 100 }, { x: 104, y: 100 }, { x: 400, y: 300 }];
  const out = spreadMarkers(crowded, 30);
  const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  for (let i = 0; i < 3; i++) {
    for (let j = i + 1; j < 3; j++) assert.ok(apart(out[i], out[j]) >= 29, `${i} and ${j}`);
  }
  assert.deepEqual(out[3], { x: 400, y: 300 });
  assert.deepEqual(spreadMarkers(crowded, 30), out);
  const seven = spreadMarkers(Array.from({ length: 7 }, () => ({ x: 50, y: 50 })), 30);
  for (let i = 0; i < 7; i++) {
    for (let j = i + 1; j < 7; j++) assert.ok(apart(seven[i], seven[j]) >= 29, `${i} and ${j}`);
    assert.ok(apart(seven[i], { x: 50, y: 50 }) < 80);
  }
});

test('an address source is named by its site, or by the registry it came from', () => {
  assert.equal(addressSourceLabel('https://www.example.org/contact'), 'example.org');
  assert.equal(addressSourceLabel('Example Registry, organization record ABC, read 2026-12-29'), 'Example Registry');
  assert.equal(addressSourceLabel(''), '');
});

test('events come back soonest first and past ones are left out', () => {
  const events = [
    { title: 'Later', event_date: '2027-03-01', url: '', where: '', org: '' },
    { title: 'Past', event_date: '2026-12-01', url: '', where: '', org: '' },
    { title: 'Sooner', event_date: '2027-01-15', url: '', where: '', org: '' },
  ];
  assert.deepEqual(sortedEvents(events, '2026-12-29').map((e) => e.title), ['Sooner', 'Later']);
});

test('the terrain file holds exactly one height for every cell', () => {
  const bytes = fs.statSync(path.join(process.cwd(), 'public/front-range/terrain-v1.bin')).size;
  assert.equal(bytes, meta.width * meta.height * 2);
});

test('height is read at cell centers and blended between them', () => {
  const small = { width: 2, height: 2, west: 0, east: 2, south: 0, north: 2 };
  const heights = [100, 200, 300, 400];
  assert.equal(elevationAt(heights, small, 0.5, 1.5), 100);
  assert.equal(elevationAt(heights, small, 1.5, 0.5), 400);
  assert.equal(elevationAt(heights, small, 1, 1.5), 150);
  assert.equal(elevationAt(heights, small, 1, 1), 250);
  assert.equal(elevationAt(heights, small, -5, 9), 100);
});

test('the middle of the map is the middle of the model, north away from the viewer', () => {
  const center = toWorld(meta, (meta.west + meta.east) / 2, (meta.south + meta.north) / 2);
  assert.ok(Math.abs(center.x) < 1e-9 && Math.abs(center.z) < 1e-9);
  assert.ok(toWorld(meta, meta.east, meta.north).x > 0);
  assert.ok(toWorld(meta, meta.east, meta.north).z < 0);
  const size = worldSize(meta);
  assert.ok(Math.abs(size.depthKm - 2.2 * 111.32) < 0.01);
  assert.ok(size.widthKm > 125 && size.widthKm < 132);
});

test('the color ramp runs from light plains to dark forest to pale summits', () => {
  const brightness = (m) => rampColor(m).reduce((a, b) => a + b, 0);
  assert.ok(brightness(1500) > brightness(2900));
  assert.ok(brightness(4200) > brightness(2900));
  for (const m of [1000, 1500, 2500, 3500, 5000]) {
    assert.ok(rampColor(m).every((v) => Number.isInteger(v) && v >= 0 && v <= 255));
  }
});

test('the data on the site still passes every rule of the copy step', { skip: !hasData }, () => {
  // No person described by role, no link to a page about people, no figure in a card line.
  const onSite = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  assert.doesNotThrow(() => publicMapData({ ...onSite, hidden: [] }));
});

test('the copied data carries no held-back entries and every group is one the page knows', { skip: !hasData }, () => {
  const data = JSON.parse(read(DATA_FILE));
  assert.deepEqual(Object.keys(data), ['generated', 'orgs', 'edges', 'events']);
  const known = new Set(GROUPS.map((g) => g.id));
  assert.deepEqual(data.orgs.filter((o) => !known.has(o.group)).map((o) => o.name), []);
  const places = toPlaces(data.orgs);
  assert.equal(places.reduce((n, p) => n + p.orgs.length, 0), data.orgs.length);
  assert.equal(toCities(places).reduce((n, c) => n + c.count, 0), data.orgs.length);
});

test('the map page and its parts use no long dashes', () => {
  const files = [
    'app/front-range-health-map/page.tsx',
    ...fs.readdirSync(path.join(process.cwd(), 'components/front-range')).map((f) => `components/front-range/${f}`),
    'lib/front-range/map.ts',
  ];
  for (const file of files) assert.equal(/\u2014|\u2013/.test(read(file)), false, file);
});

test('the map page credits both data agencies and says neither endorses it', () => {
  const page = fs.readFileSync(new URL('../app/front-range-health-map/page.tsx', import.meta.url), 'utf8');
  assert.match(page, /terrainMeta\.elevationSource/);
  assert.match(page, /lines\.i25Source/);
  assert.match(page, /not endorsed or certified by either/);
  // Not every point came from the geocoder, so the page must not say it did.
  assert.match(page, /geocoder for most entries/);
});

test('the map page names only the sources its points come from', () => {
  const page = fs.readFileSync(new URL('../app/front-range-health-map/page.tsx', import.meta.url), 'utf8');
  // Every point is a Census geocoder match or a Geological Survey place name record.
  assert.doesNotMatch(page, /wikipedia/i);
  assert.match(page, /Geological Survey place name record/);
});

test('the map page links to no map provider and loads nothing from another host', () => {
  const files = [
    'app/front-range-health-map/page.tsx',
    ...fs.readdirSync(path.join(process.cwd(), 'components/front-range')).map((f) => `components/front-range/${f}`),
  ];
  for (const file of files) {
    const source = read(file);
    assert.equal(/google\.[a-z]+\/maps|maps\.apple|openstreetmap|mapbox|bing\.com\/maps|waze/i.test(source), false, file);
    assert.equal(/<script[^>]+src=|https?:\/\/[^'"\s]*\.(js|css)\b/i.test(source), false, file);
  }
});

test('the map can fill the screen and be left again by button or Escape', () => {
  const explorer = read('components/front-range/map-explorer.tsx');
  assert.match(explorer, /aria-pressed=\{full\}/);
  assert.match(explorer, /Exit full screen/);
  assert.match(explorer, /'Full screen'/);
  assert.match(explorer, /event\.key === 'Escape'/);
  // The browser's own full screen call is not offered for page elements on iPhone, so it is not used.
  assert.doesNotMatch(explorer, /requestFullscreen/);
});

test('in full screen the page behind neither scrolls nor takes the keyboard, and is restored after', () => {
  const explorer = read('components/front-range/map-explorer.tsx');
  assert.match(explorer, /style\.overflow = 'hidden'/);
  assert.match(explorer, /style\.overflow = before/);
  assert.match(explorer, /\.inert = true/);
  assert.match(explorer, /\.inert = false/);
});

test('both map views take gestures directly while the map fills the screen', () => {
  assert.match(read('components/front-range/stage.ts'), /setImmersive\(on: boolean\): void/);
  const relief = read('components/front-range/stage-3d.tsx');
  const flat = read('components/front-range/stage-flat.tsx');
  assert.match(relief, /setImmersive\(on\)/);
  assert.match(flat, /setImmersive\(on\)/);
  // Embedded, an up or down drag scrolls the page. Filling the screen, every drag belongs to the map.
  assert.match(relief, /touchAction = on \? 'none' : 'pan-y'/);
  assert.match(relief, /enableZoom = immersive/);
  assert.match(flat, /zoomed \|\| immersive \? 'none' : 'auto'/);
});
