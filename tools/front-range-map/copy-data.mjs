// Copies the map export into the site, keeping only what the page shows.
// Usage: node tools/front-range-map/copy-data.mjs <path to map-data.json> [repo root]
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// The same box the terrain is built for (see build-terrain.mjs).
const MAP_BOUNDS = { west: -105.9, east: -104.4, south: 38.6, north: 40.8 };
const OUTPUT = 'apps/web/lib/front-range/map-data.json';
const DASHES = /\u2014|\u2013|--/;
const WEB_ADDRESS = /^https?:\/\/\S+$/;
// The map lists organizations, not people. A link that lands on a page about people, or a relationship
// that describes someone by their role, points at one identifiable person.
const PEOPLE_PAGE = /leadership|staff|board|people|team/i;
const ROLE_WORD = /\b(officer|leader|director|executive|staff|physician|doctor|chair|president|chief|founder|dean|chancellor|professor|employee|board|panel)/i;
// Card lines say what an organization is. Prices, amounts, counts and dates go stale and are not ours to state.
const FIGURE = /[0-9$]/;

const text = (value) => (typeof value === 'string' ? value.trim() : '');

function checkWording(label, values) {
  for (const value of values) {
    if (DASHES.test(value)) throw new Error(`${label}: a long dash or double hyphen in "${value}"`);
  }
}

function checkLink(label, field, value) {
  if (WEB_ADDRESS.test(value) && PEOPLE_PAGE.test(value)) {
    throw new Error(`${label}: ${field} lands on a page about people (${value}). Use the home or about page.`);
  }
}

function publicOrg(raw) {
  const label = text(raw.name) || text(raw.id) || 'an organization';
  for (const field of ['id', 'name', 'city', 'address', 'what']) {
    if (!text(raw[field])) throw new Error(`${label}: ${field} is missing`);
  }
  for (const [field, low, high] of [
    ['lat', MAP_BOUNDS.south, MAP_BOUNDS.north],
    ['lon', MAP_BOUNDS.west, MAP_BOUNDS.east],
  ]) {
    const value = raw[field];
    if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`${label}: ${field} is not a number`);
    if (value < low || value > high) throw new Error(`${label}: ${field} ${value} is outside the map`);
  }
  if (!['own', 'anchor'].includes(raw.place_kind)) throw new Error(`${label}: place_kind must be own or anchor`);
  const url = text(raw.url);
  if (url && !WEB_ADDRESS.test(url)) throw new Error(`${label}: url is not a web address`);

  const org = {
    id: text(raw.id),
    name: text(raw.name),
    group: text(raw.group).toLowerCase() || 'other',
    category: text(raw.category),
    city: text(raw.city),
    address: text(raw.address),
    lat: raw.lat,
    lon: raw.lon,
    address_source: text(raw.address_source),
    place_kind: raw.place_kind,
    what: text(raw.what),
    url,
  };
  checkWording(label, [org.name, org.category, org.city, org.address, org.what]);
  checkLink(label, 'url', org.url);
  checkLink(label, 'address_source', org.address_source);
  if (FIGURE.test(org.what)) throw new Error(`${label}: the card line states a figure ("${org.what}"). Say what the organization is.`);
  return org;
}

/** The part of the export that may be public: no held-back entries, no working notes. */
export function publicMapData(source) {
  if (!Array.isArray(source?.orgs)) throw new Error('the export has no orgs list');
  const orgs = source.orgs.map(publicOrg);

  const ids = new Set();
  for (const org of orgs) {
    if (ids.has(org.id)) throw new Error(`${org.id} appears twice`);
    ids.add(org.id);
  }
  for (const held of source.hidden ?? []) {
    if (ids.has(held.id)) throw new Error(`${held.id} is shown and also on the held back list`);
  }

  const edges = (source.edges ?? []).map((raw) => {
    const edge = { from: text(raw.from), to: text(raw.to), relation: text(raw.relation), source: text(raw.source) };
    const label = `relationship ${edge.from} to ${edge.to}`;
    if (!ids.has(edge.from) || !ids.has(edge.to)) throw new Error(`${label}: one end is not shown on the map`);
    if (!edge.relation) throw new Error(`${label}: relation is missing`);
    if (!WEB_ADDRESS.test(edge.source)) throw new Error(`${label}: it has no source page`);
    checkWording(label, [edge.relation]);
    if (ROLE_WORD.test(edge.relation)) throw new Error(`${label}: "${edge.relation}" describes a person by role. Keep organization to organization lines only.`);
    checkLink(label, 'source', edge.source);
    return edge;
  });

  const events = (source.events ?? []).map((raw) => {
    const event = {
      title: text(raw.title),
      url: text(raw.url),
      event_date: text(raw.event_date),
      where: text(raw.where),
      org: text(raw.org),
    };
    if (!event.title || !/^\d{4}-\d{2}-\d{2}$/.test(event.event_date)) throw new Error('an event needs a title and a YYYY-MM-DD date');
    if (event.url && !WEB_ADDRESS.test(event.url)) throw new Error(`event ${event.title}: url is not a web address`);
    checkWording(`event ${event.title}`, [event.title, event.where]);
    return event;
  });

  return { generated: text(source.generated), orgs, edges, events };
}

async function main([sourcePath, repoRoot = '.']) {
  if (!sourcePath) {
    console.error('Usage: copy-data.mjs <path to map-data.json> [repo root]');
    process.exit(1);
  }
  const data = publicMapData(JSON.parse(await readFile(sourcePath, 'utf8')));
  const target = join(resolve(repoRoot), OUTPUT);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, JSON.stringify(data, null, 2) + '\n');
  console.log(`${OUTPUT}: ${data.orgs.length} organizations, ${data.edges.length} relationships, ${data.events.length} events, export dated ${data.generated}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main(process.argv.slice(2));
}
