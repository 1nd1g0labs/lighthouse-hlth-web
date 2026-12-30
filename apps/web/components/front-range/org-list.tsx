import { groupOf } from '@/lib/front-range/map';
import type { MapOrg } from '@/lib/front-range/map';
import { Glyph } from './glyph';

/** The same organizations as plain text, city by city. It reads and works without the map. */
export function OrgList({ orgs, onShow }: { orgs: MapOrg[]; onShow: (orgId: string) => void }) {
  const cities = new Map<string, MapOrg[]>();
  for (const org of orgs) cities.set(org.city, [...(cities.get(org.city) ?? []), org]);
  const ordered = [...cities.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));

  if (ordered.length === 0) {
    return <p className="text-body text-stone">No organization matches these choices. Clear a filter to see more.</p>;
  }

  return (
    <div className="space-y-12">
      {ordered.map(([city, here]) => (
        <section key={city} aria-labelledby={`list-${city.replace(/\s+/g, '-').toLowerCase()}`}>
          <h3
            id={`list-${city.replace(/\s+/g, '-').toLowerCase()}`}
            className="flex items-baseline gap-3 border-b border-forest pb-2 font-display text-h4 font-medium text-forest"
          >
            {city}
            <span className="font-mono text-body-sm font-normal text-stone">{here.length}</span>
          </h3>
          <ul className="grid gap-x-10 md:grid-cols-2">
            {[...here]
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((org) => {
                const group = groupOf(org);
                return (
                  <li key={org.id} className="border-b border-line py-5">
                    <h4 className="font-display text-h6 font-medium text-forest">
                      {org.url ? (
                        <a
                          href={org.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline decoration-aspen decoration-2 underline-offset-4 hover:decoration-forest"
                        >
                          {org.name}
                          <span className="sr-only"> (opens in a new tab)</span>
                        </a>
                      ) : (
                        org.name
                      )}
                    </h4>
                    <p className="mt-2 text-body text-slate">{org.what}</p>
                    <p className="mt-2 flex items-center gap-2 text-body-sm text-stone">
                      <span style={{ color: group.color }}>
                        <Glyph shape={group.shape} size={12} />
                      </span>
                      {group.label}
                    </p>
                    <p className="mt-1 text-body-sm text-stone">{org.address}</p>
                    <button
                      type="button"
                      onClick={() => onShow(org.id)}
                      className="mt-3 text-body-sm font-medium text-forest underline underline-offset-4 hover:decoration-aspen"
                    >
                      Show on the map<span className="sr-only">: {org.name}</span>
                    </button>
                  </li>
                );
              })}
          </ul>
        </section>
      ))}
    </div>
  );
}
