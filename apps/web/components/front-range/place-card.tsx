'use client';

import { useEffect, useRef, useState } from 'react';
import { addressSourceLabel, formatCoordinates, groupOf, relationsFor } from '@/lib/front-range/map';
import type { MapData, MapOrg, MapPlace } from '@/lib/front-range/map';
import { Glyph } from './glyph';

const link =
  'text-forest underline decoration-aspen decoration-2 underline-offset-4 hover:decoration-forest';
const label = 'font-mono text-[11px] uppercase tracking-[0.16em] text-stone';

/** Puts text on the clipboard, with the older selection method as a fallback. */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.appendChild(field);
    field.select();
    const done = document.execCommand('copy');
    field.remove();
    return done;
  }
}

function CopyRow({ name, value, mono = false }: { name: string; value: string; mono?: boolean }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    setState((await copyText(value)) ? 'copied' : 'failed');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState('idle'), 2400);
  };

  return (
    <div className="flex items-start justify-between gap-3 border-t border-line py-3">
      <div className="min-w-0">
        <div className={label}>{name}</div>
        <div className={`mt-1 break-words text-body-sm text-slate ${mono ? 'font-mono' : ''}`}>{value}</div>
      </div>
      <button
        type="button"
        onClick={copy}
        aria-label={`Copy ${name.toLowerCase()}`}
        className="shrink-0 rounded border border-forest px-3 py-1.5 text-body-sm font-medium text-forest hover:bg-forest hover:text-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
      >
        {state === 'copied' ? 'Copied' : 'Copy'}
      </button>
      <span role="status" className="sr-only">
        {state === 'copied' ? `${name} copied.` : state === 'failed' ? `Copying did not work. Select the ${name.toLowerCase()} and copy it by hand.` : ''}
      </span>
    </div>
  );
}

function OrgBlock({
  org,
  data,
  showAddress,
  onSelectOrg,
}: {
  org: MapOrg;
  data: MapData;
  showAddress: boolean;
  onSelectOrg: (orgId: string) => void;
}) {
  const group = groupOf(org);
  const relations = relationsFor(org.id, data);
  const source = addressSourceLabel(org.address_source);
  const sourceIsLink = /^https?:\/\//.test(org.address_source);

  return (
    <article className="border-t border-line py-5 first:border-t-0 first:pt-0">
      <p className="flex items-center gap-2 text-body-sm text-stone">
        <span style={{ color: group.color }}>
          <Glyph shape={group.shape} />
        </span>
        {group.label}
        {org.category ? ` · ${org.category}` : ''}
      </p>
      <h3 className="mt-2 font-display text-h5 font-medium text-forest">{org.name}</h3>
      <p className="mt-2 text-body text-slate">{org.what}</p>
      {org.url && (
        <p className="mt-3 text-body-sm">
          <a href={org.url} target="_blank" rel="noopener noreferrer" className={link}>
            {addressSourceLabel(org.url)}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </p>
      )}
      {org.place_kind === 'anchor' && (
        <p className="mt-3 text-body-sm text-stone">It publishes no address of its own. Shown at a related site, named in the address source below.</p>
      )}
      {showAddress && (
        <div className="mt-4">
          <CopyRow name="Address" value={org.address} />
        </div>
      )}
      {source && (
        <p className="mt-2 text-body-sm text-stone">
          Address from{' '}
          {sourceIsLink ? (
            <a href={org.address_source} target="_blank" rel="noopener noreferrer" className={link}>
              {source}
            </a>
          ) : (
            source
          )}
        </p>
      )}
      {relations.length > 0 && (
        <div className="mt-4">
          <div className={label}>Connections on this map</div>
          <ul className="mt-2 space-y-2">
            {relations.map((r) => {
              const other = (
                <button type="button" onClick={() => onSelectOrg(r.other.id)} className={`${link} text-left`}>
                  {r.other.name}
                </button>
              );
              return (
                <li key={`${r.other.id}-${r.relation}`} className="text-body-sm text-slate">
                  {r.outward ? <span className="font-medium">{org.name}</span> : other}
                  <span className="italic text-stone">, {r.relation}, </span>
                  {r.outward ? other : <span className="font-medium">{org.name}</span>}.{' '}
                  <a href={r.source} target="_blank" rel="noopener noreferrer" className={link}>
                    Source
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </article>
  );
}

/** Everything at one marker: who is there, the address and the coordinates, each ready to copy. */
export function PlaceCard({
  place,
  data,
  onSelectOrg,
  onClose,
}: {
  place: MapPlace;
  data: MapData;
  onSelectOrg: (orgId: string) => void;
  onClose: () => void;
}) {
  const several = place.orgs.length > 1;
  return (
    <section aria-label={several ? `${place.orgs.length} organizations at one place in ${place.city}` : place.orgs[0].name}>
      <div className="flex items-start justify-between gap-4">
        <p className={label}>
          {place.city}
          {several ? ` · ${place.orgs.length} organizations at this place` : ''}
        </p>
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 text-body-sm text-stone underline underline-offset-4 hover:text-forest"
        >
          Close
        </button>
      </div>
      <div className="mt-4">
        {place.orgs.map((org) => (
          <OrgBlock
            key={org.id}
            org={org}
            data={data}
            showAddress={place.address === null}
            onSelectOrg={onSelectOrg}
          />
        ))}
      </div>
      {place.address !== null && <CopyRow name="Address" value={place.address} />}
      <CopyRow name="Coordinates" value={formatCoordinates(place.lat, place.lon)} mono />
      <p className="border-t border-line pt-3 text-body-sm text-stone">
        Paste either one into the directions tool you already use.
      </p>
    </section>
  );
}
