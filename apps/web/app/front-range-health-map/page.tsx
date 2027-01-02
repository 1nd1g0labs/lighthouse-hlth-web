import type { Metadata } from 'next';
import { AsOf } from '@/components/as-of';
import { Section } from '@/components/section';
import { MapExplorer } from '@/components/front-range/map-explorer';
import { RELIEF_EXAGGERATION } from '@/lib/front-range/terrain';
import { sortedEvents, toCities, toPlaces } from '@/lib/front-range/map';
import type { MapData } from '@/lib/front-range/map';
import lines from '@/lib/front-range/lines.json';
import mapData from '@/lib/front-range/map-data.json';
import terrainMeta from '@/lib/front-range/terrain-meta.json';

const SITE_URL = 'https://www.lighthousehlth.com';
const TITLE = 'Front Range Health Map';
const DESCRIPTION =
  "A relief map of organizations along Colorado's Front Range whose work touches patient health, the cost of care and its quality, each with a link, an address and coordinates.";
const CORRECTIONS = 'nick@lighthousehlth.com';
const url = `${SITE_URL}/front-range-health-map`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: url },
  openGraph: { title: TITLE, description: DESCRIPTION, url, siteName: 'Lighthouse HLTH', type: 'website' },
};

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** "2026-12-29" as "December 29, 2026", with no time zone in play. */
function longDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  return `${MONTHS[month - 1]} ${day}, ${year}`;
}

const eyebrow = 'font-mono text-[11px] uppercase tracking-[0.16em] text-stone';
const link = 'text-forest underline decoration-aspen decoration-2 underline-offset-4 hover:decoration-forest';

export default function FrontRangeHealthMapPage() {
  const data = mapData as unknown as MapData;
  const cities = toCities(toPlaces(data.orgs));
  const events = sortedEvents(data.events, new Date().toISOString().slice(0, 10));
  const orgName = (id: string) => data.orgs.find((o) => o.id === id)?.name ?? '';

  return (
    <Section className="bg-canvas">
      <header className="mb-8 max-w-3xl">
        <div className={eyebrow}>Colorado · Front Range</div>
        <h1 className="mt-3 font-display text-h2 font-medium text-forest">{TITLE}</h1>
        <p className="mt-4 text-body-lg text-stone">
          Organizations along Colorado&apos;s Front Range whose work touches patient health, the cost of care and its
          quality, each placed where it is.
        </p>
        <AsOf
          asOf={`${longDate(data.generated)}, the date this list was last built`}
          next="April 2027, when each entry's link and address are read again"
          className="mt-4"
        />
      </header>

      <MapExplorer data={data} meta={terrainMeta} lines={lines} />

      {events.length > 0 && (
        <section aria-labelledby="map-events" className="mt-16 max-w-3xl">
          <h2 id="map-events" className="font-display text-h3 font-medium text-forest">
            Coming up
          </h2>
          <ul className="mt-6">
            {events.map((event) => (
              <li key={`${event.event_date}-${event.title}`} className="border-t border-line py-4">
                <div className={eyebrow}>{longDate(event.event_date)}</div>
                <p className="mt-1 text-body text-slate">
                  {event.url ? (
                    <a href={event.url} target="_blank" rel="noopener noreferrer" className={link}>
                      {event.title}
                    </a>
                  ) : (
                    event.title
                  )}
                </p>
                <p className="mt-1 text-body-sm text-stone">
                  {[orgName(event.org), event.where].filter(Boolean).join(', ')}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="about-map" className="mt-16 max-w-3xl border-t border-line pt-8">
        <h2 id="about-map" className="font-display text-h3 font-medium text-forest">
          About this map
        </h2>
        <div className="mt-4 space-y-4 text-body text-slate">
          <p>
            The map shows {data.orgs.length} organizations in {cities.length} cities. The entries were gathered on{' '}
            {longDate(data.generated)}, from each organization&apos;s own pages and from public records. Every
            connection between two organizations links to the page it was read from.
          </p>
          <p>
            It is incomplete. An organization whose street address could not be confirmed is left off for now, and
            many that belong here have not been added yet. Being listed does not mean an organization endorses
            Lighthouse HLTH, or that Lighthouse HLTH endorses it.
          </p>
          <p>
            To correct an entry or suggest one, write to{' '}
            <a href={`mailto:${CORRECTIONS}`} className={link}>
              {CORRECTIONS}
            </a>
            .
          </p>
          <p className="text-body-sm text-stone">
            Terrain: {terrainMeta.elevationSource}. Interstate 25: {lines.i25Source}. Coordinates: the U.S.
            Census Bureau geocoder for most entries. Where it could not match a campus address, the point comes from
            a U.S. Geological Survey place name record. This page uses data from both agencies and is
            not endorsed or certified by either. The line
            marking where the mountains begin is drawn from the elevation data and is not
            a surveyed boundary. Heights are drawn {RELIEF_EXAGGERATION} times taller than they are, so the relief
            reads at this scale. The map is hosted on this site and loads nothing from a map service.
          </p>
        </div>
      </section>
    </Section>
  );
}
