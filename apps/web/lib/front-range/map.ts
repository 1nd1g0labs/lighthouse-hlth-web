// Shapes the map export for the page: organizations into places, places into cities.
// No imports, so the tests can load this file directly.

export interface MapOrg {
  id: string;
  name: string;
  group: string;
  category: string;
  city: string;
  address: string;
  lat: number;
  lon: number;
  address_source: string;
  place_kind: 'own' | 'anchor';
  what: string;
  url: string;
}

export interface MapEdge {
  from: string;
  to: string;
  relation: string;
  source: string;
}

export interface MapEvent {
  title: string;
  url: string;
  event_date: string;
  where: string;
  org: string;
}

export interface MapData {
  generated: string;
  orgs: MapOrg[];
  edges: MapEdge[];
  events: MapEvent[];
}

export type MarkerShape =
  | 'plus'
  | 'diamond'
  | 'triangle'
  | 'square'
  | 'pentagon'
  | 'circle'
  | 'ring';

export interface MapGroup {
  id: string;
  label: string;
  shape: MarkerShape;
  color: string;
}

/** One building or campus address: every organization pinned to the same coordinates. */
export interface MapPlace {
  id: string;
  lat: number;
  lon: number;
  city: string;
  /** The shared address, or null when the organizations here write it differently. */
  address: string | null;
  orgs: MapOrg[];
}

export interface MapCity {
  name: string;
  lat: number;
  lon: number;
  count: number;
  placeIds: string[];
}

export interface GeoWindow {
  west: number;
  east: number;
  south: number;
  north: number;
  widthKm: number;
  heightKm: number;
}

export interface Relation {
  other: MapOrg;
  relation: string;
  source: string;
  /** True when the selected organization is the one the relation starts from. */
  outward: boolean;
}

// Each group has its own shape, so color is never the only thing telling two apart.
// Colors were checked together for contrast on white and for color-blind separation.
export const GROUPS: MapGroup[] = [
  { id: 'care delivery', label: 'Care delivery', shape: 'plus', color: '#C4532A' },
  { id: 'research and universities', label: 'Research and universities', shape: 'diamond', color: '#1F7FB5' },
  { id: 'innovation and startups', label: 'Innovation and startups', shape: 'triangle', color: '#A87B00' },
  { id: 'payers, funders and investors', label: 'Payers, funders and investors', shape: 'square', color: '#2F7D4F' },
  { id: 'policy, advocacy and associations', label: 'Policy, advocacy and associations', shape: 'pentagon', color: '#6B5BB5' },
  { id: 'health data', label: 'Health data', shape: 'circle', color: '#A03B66' },
];

export const OTHER_GROUP: MapGroup = { id: 'other', label: 'Other', shape: 'ring', color: '#6B6F66' };

const KM_PER_DEGREE = 111.32;
const kmPerDegreeLon = (lat: number) => KM_PER_DEGREE * Math.cos((lat * Math.PI) / 180);
const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);

export function groupOf(org: Pick<MapOrg, 'group'>): MapGroup {
  return GROUPS.find((g) => g.id === org.group) ?? OTHER_GROUP;
}

/** The group every organization at a place shares, or null when they differ. */
export function placeGroup(place: MapPlace): MapGroup | null {
  const first = groupOf(place.orgs[0]);
  return place.orgs.every((o) => groupOf(o) === first) ? first : null;
}

export function toPlaces(orgs: MapOrg[]): MapPlace[] {
  const byCoordinates = new Map<string, MapOrg[]>();
  for (const org of orgs) {
    const key = `${org.lat},${org.lon}`;
    byCoordinates.set(key, [...(byCoordinates.get(key) ?? []), org]);
  }
  return [...byCoordinates.values()]
    .map((here) => {
      const sorted = [...here].sort(byName);
      const [first] = sorted;
      return {
        id: `place-${first.id}`,
        lat: first.lat,
        lon: first.lon,
        city: first.city,
        address: sorted.every((o) => o.address === first.address) ? first.address : null,
        orgs: sorted,
      };
    })
    .sort((a, b) => a.city.localeCompare(b.city) || byName(a.orgs[0], b.orgs[0]));
}

/** Cities by number of organizations, each placed at the average position of its organizations. */
export function toCities(places: MapPlace[]): MapCity[] {
  const cities = new Map<string, MapCity>();
  for (const place of places) {
    const city = cities.get(place.city) ?? { name: place.city, lat: 0, lon: 0, count: 0, placeIds: [] };
    city.lat += place.lat * place.orgs.length;
    city.lon += place.lon * place.orgs.length;
    city.count += place.orgs.length;
    city.placeIds.push(place.id);
    cities.set(place.city, city);
  }
  return [...cities.values()]
    .map((c) => ({ ...c, lat: c.lat / c.count, lon: c.lon / c.count }))
    .sort((a, b) => b.count - a.count || byName(a, b));
}

/** The relationships that touch one organization, from either end. */
export function relationsFor(orgId: string, data: Pick<MapData, 'orgs' | 'edges'>): Relation[] {
  const find = (id: string) => data.orgs.find((o) => o.id === id);
  const relations: Relation[] = [];
  for (const edge of data.edges) {
    if (edge.from !== orgId && edge.to !== orgId) continue;
    const outward = edge.from === orgId;
    const other = find(outward ? edge.to : edge.from);
    if (other) relations.push({ other, relation: edge.relation, source: edge.source, outward });
  }
  return relations;
}

/** Latitude then longitude in decimal degrees, the form map and navigation tools accept. */
export function formatCoordinates(lat: number, lon: number): string {
  return `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
}

/** A site name for a web address, or the registry name when the source is a written record. */
export function addressSourceLabel(source: string): string {
  if (/^https?:\/\//.test(source)) {
    try {
      return new URL(source).hostname.replace(/^www\./, '');
    } catch {
      return '';
    }
  }
  return source.split(',')[0].trim();
}

const MIN_CITY_VIEW_KM = 8;

/** A view that holds every place in a city with room to spare, shaped to the screen. */
export function cityWindow(city: MapCity, places: MapPlace[], aspect: number): GeoWindow {
  const here = places.filter((p) => city.placeIds.includes(p.id));
  const lats = here.length ? here.map((p) => p.lat) : [city.lat];
  const lons = here.length ? here.map((p) => p.lon) : [city.lon];
  const south = Math.min(...lats);
  const north = Math.max(...lats);
  const west = Math.min(...lons);
  const east = Math.max(...lons);
  const lat = (south + north) / 2;
  const lon = (west + east) / 2;
  const spanNorthKm = (north - south) * KM_PER_DEGREE;
  const spanEastKm = (east - west) * kmPerDegreeLon(lat);
  const heightKm = Math.max(MIN_CITY_VIEW_KM, spanNorthKm * 1.5, (spanEastKm * 1.5) / aspect);
  const widthKm = heightKm * aspect;
  const halfLat = heightKm / 2 / KM_PER_DEGREE;
  const halfLon = widthKm / 2 / kmPerDegreeLon(lat);
  return { west: lon - halfLon, east: lon + halfLon, south: lat - halfLat, north: lat + halfLat, widthKm, heightKm };
}

/**
 * Moves labels apart until no two overlap, each pair along the direction that needs the smaller move.
 * A label with nothing on top of it does not move. The result depends only on the input.
 */
export function spreadBoxes(
  boxes: { x: number; y: number; w: number; h: number }[],
  gap: number,
): { x: number; y: number }[] {
  const out = boxes.map((b) => ({ x: b.x, y: b.y }));
  const SETTLE_ROUNDS = 90;
  for (let round = 0; round < SETTLE_ROUNDS + 40; round++) {
    const pull = round < SETTLE_ROUNDS ? 0.1 : 0;
    for (let i = 0; i < out.length; i++) {
      out[i].x += (boxes[i].x - out[i].x) * pull;
      out[i].y += (boxes[i].y - out[i].y) * pull;
    }
    let moved = false;
    for (let i = 0; i < out.length; i++) {
      for (let j = i + 1; j < out.length; j++) {
        const overlapX = Math.min(out[i].x + boxes[i].w, out[j].x + boxes[j].w) - Math.max(out[i].x, out[j].x) + gap;
        const overlapY = Math.min(out[i].y + boxes[i].h, out[j].y + boxes[j].h) - Math.max(out[i].y, out[j].y) + gap;
        if (overlapX <= 0 || overlapY <= 0) continue;
        const axis = overlapY <= overlapX ? 'y' : 'x';
        const size = axis === 'y' ? 'h' : 'w';
        const start = (k: number) => boxes[k][axis] + boxes[k][size] / 2;
        // Labels keep the order they started in, so the northern one stays on top. A tie goes by list order.
        const direction = start(j) >= start(i) ? 1 : -1;
        const push = (axis === 'y' ? overlapY : overlapX) / 2 + 0.01;
        out[i][axis] -= direction * push;
        out[j][axis] += direction * push;
        moved = true;
      }
    }
    if (!moved && pull === 0) break;
  }
  return out;
}

/**
 * Moves markers apart until none is closer than minDistance to another.
 * A marker with no close neighbor does not move. The result depends only on the input.
 */
export function spreadMarkers(points: { x: number; y: number }[], minDistance: number): { x: number; y: number }[] {
  const out = points.map((p) => ({ x: p.x, y: p.y }));
  const SETTLE_ROUNDS = 90;
  for (let round = 0; round < SETTLE_ROUNDS + 40; round++) {
    // While settling, each marker is drawn back toward its true spot, which keeps a crowd compact.
    const pull = round < SETTLE_ROUNDS ? 0.1 : 0;
    for (let i = 0; i < out.length; i++) {
      out[i].x += (points[i].x - out[i].x) * pull;
      out[i].y += (points[i].y - out[i].y) * pull;
    }
    let moved = false;
    for (let i = 0; i < out.length; i++) {
      for (let j = i + 1; j < out.length; j++) {
        let dx = out[j].x - out[i].x;
        let dy = out[j].y - out[i].y;
        let distance = Math.hypot(dx, dy);
        if (distance >= minDistance) continue;
        if (distance < 0.01) {
          // Exactly stacked: pick a direction from the pair's position in the list.
          const angle = (i * 7 + j * 13) * 2.399963;
          dx = Math.cos(angle);
          dy = Math.sin(angle);
          distance = 1;
        }
        const push = (minDistance - distance) / 2 + 0.01;
        out[i].x -= (dx / distance) * push;
        out[i].y -= (dy / distance) * push;
        out[j].x += (dx / distance) * push;
        out[j].y += (dy / distance) * push;
        moved = true;
      }
    }
    if (!moved && pull === 0) break;
  }
  return out;
}

/** Events on or after a given day, soonest first. Dates are YYYY-MM-DD. */
export function sortedEvents(events: MapEvent[], today: string): MapEvent[] {
  return events
    .filter((e) => e.event_date >= today)
    .sort((a, b) => a.event_date.localeCompare(b.event_date));
}
