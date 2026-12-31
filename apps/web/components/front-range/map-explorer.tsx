'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Maximize2, Minimize2, Minus, Plus, RotateCcw, RotateCw } from 'lucide-react';
import {
  GROUPS,
  cityWindow,
  groupOf,
  placeGroup,
  spreadBoxes,
  spreadMarkers,
  toCities,
  toPlaces,
} from '@/lib/front-range/map';
import type { MapData, MapOrg } from '@/lib/front-range/map';
import { decodeHeights } from '@/lib/front-range/terrain';
import type { TerrainMeta } from '@/lib/front-range/terrain';
import { Glyph } from './glyph';
import { OrgList } from './org-list';
import { PlaceCard } from './place-card';
import { LINE_COLORS } from './stage';
import type { MapLines, StageHandle, StageView } from './stage';
import StageFlat from './stage-flat';

// The 3D library is fetched only when the relief view is shown.
const Stage3D = dynamic(() => import('./stage-3d'), { ssr: false });

const TERRAIN_URL = '/front-range/terrain-v1.bin';
/** Closer than this many screen pixels per kilometer, cities open into single places. */
const DETAIL_PX_PER_KM = 9;
const CHIP_PX = 30;
const STEM_PX = 24;
const MIXED_COLOR = '#2A2E2A';

type Mode = '3d' | 'flat';

const label = 'font-mono text-[11px] uppercase tracking-[0.16em] text-stone';
const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest';
const chip = (on: boolean) =>
  `inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-body-sm ${focusRing} ${
    on ? 'border-forest bg-forest text-paper' : 'border-line bg-white text-slate hover:border-forest'
  }`;
const tool = `grid h-9 w-9 place-items-center rounded border border-line bg-white text-forest hover:border-forest ${focusRing}`;

function useElements<T extends Element>() {
  const elements = useRef(new Map<string, T>());
  const set = useCallback(
    (id: string) => (element: T | null) => {
      if (element) elements.current.set(id, element);
      else elements.current.delete(id);
    },
    [],
  );
  return [elements, set] as const;
}

export function MapExplorer({ data, meta, lines }: { data: MapData; meta: TerrainMeta; lines: MapLines }) {
  const places = useMemo(() => toPlaces(data.orgs), [data.orgs]);
  const cities = useMemo(() => toCities(places), [places]);

  const [mode, setMode] = useState<Mode | null>(null);
  const [can3d, setCan3d] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [heights, setHeights] = useState<Uint16Array | null>(null);
  const [problem, setProblem] = useState('');
  const [detail, setDetail] = useState(false);
  const [ready, setReady] = useState(false);
  const [city, setCity] = useState<string | null>(null);
  const [frame, setFrame] = useState<{ city: string | null; n: number }>({ city: null, n: 0 });
  const [groupIds, setGroupIds] = useState<string[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [full, setFull] = useState(false);

  const matches = useCallback(
    (org: MapOrg) => groupIds.length === 0 || groupIds.includes(groupOf(org).id),
    [groupIds],
  );
  const livePlaces = useMemo(() => places.filter((p) => p.orgs.some(matches)), [places, matches]);
  const liveIds = useMemo(() => new Set(livePlaces.map((p) => p.id)), [livePlaces]);
  const cityCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const org of data.orgs) if (matches(org)) counts.set(org.city, (counts.get(org.city) ?? 0) + 1);
    return counts;
  }, [data.orgs, matches]);
  const listed = useMemo(
    () => data.orgs.filter((o) => matches(o) && (city === null || o.city === city)),
    [data.orgs, matches, city],
  );
  const selected = places.find((p) => p.id === selectedId) ?? null;

  const handle = useRef<StageHandle | null>(null);
  const view = useRef<StageView | null>(null);
  const detailNow = useRef(false);
  const readyNow = useRef(false);
  const live = useRef(livePlaces);
  live.current = livePlaces;
  const shell = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const compass = useRef<HTMLDivElement>(null);
  const scrollTo = useRef<'card' | 'stage' | null>(null);
  const counts = useRef(cityCounts);
  counts.current = cityCounts;
  const [cityElements, setCityElement] = useElements<HTMLDivElement>();
  const [cityStems, setCityStem] = useElements<SVGGElement>();
  const [cityLabels, setCityLabel] = useElements<HTMLDivElement>();
  const [placeElements, setPlaceElement] = useElements<HTMLDivElement>();
  const [stemElements, setStemElement] = useElements<SVGGElement>();

  /** Moves every marker to where its place now sits on screen. Runs outside React, once per redraw. */
  const layout = useCallback(() => {
    const now = view.current;
    if (!now) return;
    type Spot = { x: number; y: number };
    const drawStem = (stem: SVGGElement | undefined, from: Spot, to: Spot, shown: string) => {
      const line = stem?.querySelector('line');
      const dot = stem?.querySelector('circle');
      if (!stem || !line || !dot) return;
      stem.style.visibility = shown;
      line.setAttribute('x1', String(from.x));
      line.setAttribute('y1', String(from.y));
      line.setAttribute('x2', String(to.x));
      line.setAttribute('y2', String(to.y));
      dot.setAttribute('cx', String(from.x));
      dot.setAttribute('cy', String(from.y));
    };

    if (!detailNow.current) {
      // Zoomed out: one label per city, its circle on the city, moved aside where two would overlap.
      const shownCities = cities.filter((c) => (counts.current.get(c.name) ?? 0) > 0);
      const anchors = shownCities.map((c) => now.project(c.lon, c.lat));
      const inside = (value: number, size: number, room: number) => Math.min(Math.max(value, 4), Math.max(4, room - size - 4));
      const boxes = shownCities.map((c, i) => {
        const element = cityElements.current.get(c.name);
        const h = element?.offsetHeight || 32;
        const w = element?.offsetWidth || 96;
        // The circle starts on the city. Near the right edge the label slides left to stay in view.
        return { x: inside(anchors[i].x - h / 2, w, now.width), y: inside(anchors[i].y - h / 2, h, now.height), w, h };
      });
      const placed = spreadBoxes(boxes, 4).map((spot, i) => ({ x: inside(spot.x, boxes[i].w, now.width), y: spot.y }));
      shownCities.forEach((c, i) => {
        const shown = anchors[i].visible ? 'visible' : 'hidden';
        const element = cityElements.current.get(c.name);
        if (element) {
          element.style.transform = `translate(${placed[i].x}px, ${placed[i].y}px)`;
          element.style.visibility = shown;
        }
        const half = boxes[i].h / 2;
        drawStem(cityStems.current.get(c.name), anchors[i], { x: placed[i].x + half, y: placed[i].y + half }, shown);
      });
      return;
    }

    // Zoomed in: one marker per place, fanned out where buildings sit close together.
    const anchors = live.current.map((p) => now.project(p.lon, p.lat));
    const chips = spreadMarkers(
      anchors.map((a) => ({ x: a.x, y: a.y - STEM_PX })),
      CHIP_PX + 4,
    );
    const chipsByCity = new Map<string, Spot[]>();
    live.current.forEach((place, i) => {
      const shown = anchors[i].visible ? 'visible' : 'hidden';
      const element = placeElements.current.get(place.id);
      if (element) {
        element.style.transform = `translate(${chips[i].x}px, ${chips[i].y}px)`;
        element.style.visibility = shown;
      }
      drawStem(stemElements.current.get(place.id), anchors[i], chips[i], shown);
      if (anchors[i].visible) chipsByCity.set(place.city, [...(chipsByCity.get(place.city) ?? []), chips[i]]);
    });
    // Each city's name sits just above the markers nearest the middle of the city.
    for (const c of cities) {
      const element = cityLabels.current.get(c.name);
      if (!element) continue;
      const middle = now.project(c.lon, c.lat);
      const all = chipsByCity.get(c.name) ?? [];
      const near = all.filter((chip) => Math.hypot(chip.x - middle.x, chip.y - middle.y) < 110);
      const group = near.length > 0 ? near : all;
      element.style.visibility = group.length > 0 ? 'visible' : 'hidden';
      if (group.length === 0) continue;
      const x = group.reduce((sum, chip) => sum + chip.x, 0) / group.length;
      const top = Math.min(...group.map((chip) => chip.y)) - CHIP_PX / 2;
      element.style.transform = `translate(${x}px, ${top - 26}px)`;
    }
  }, [cities, cityElements, cityStems, cityLabels, placeElements, stemElements]);

  const onView = useCallback(
    (next: StageView) => {
      view.current = next;
      const close = next.pxPerKm >= DETAIL_PX_PER_KM;
      if (close !== detailNow.current) {
        detailNow.current = close;
        setDetail(close);
      }
      if (!readyNow.current) {
        readyNow.current = true;
        setReady(true);
      }
      if (compass.current) compass.current.style.transform = `rotate(${next.bearing}rad)`;
      layout();
    },
    [layout],
  );

  useLayoutEffect(layout, [layout, detail, groupIds, selectedId, mode, full]);

  useEffect(() => {
    handle.current?.setImmersive(full);
  }, [full, ready, mode]);

  // While the map fills the screen, the page behind neither scrolls nor takes the keyboard. Escape leaves.
  useEffect(() => {
    if (!full) return;
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = 'hidden';
    const others: HTMLElement[] = [];
    for (let node: HTMLElement | null = shell.current; node && node !== document.body; node = node.parentElement) {
      for (const sibling of Array.from(node.parentElement?.children ?? [])) {
        if (sibling === node || !(sibling instanceof HTMLElement) || sibling.inert) continue;
        sibling.inert = true;
        others.push(sibling);
      }
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFull(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      root.style.overflow = before;
      for (const element of others) element.inert = false;
      window.removeEventListener('keydown', onKey);
    };
  }, [full]);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let webgl = false;
    try {
      webgl = Boolean(document.createElement('canvas').getContext('webgl2'));
    } catch {
      webgl = false;
    }
    setReduced(reduce);
    setCan3d(webgl);
    setMode(!reduce && webgl ? '3d' : 'flat');

    let cancelled = false;
    fetch(TERRAIN_URL)
      .then((response) => {
        if (!response.ok) throw new Error(String(response.status));
        return response.arrayBuffer();
      })
      .then((buffer) => {
        if (!cancelled) setHeights(decodeHeights(buffer, meta));
      })
      .catch(() => {
        if (!cancelled) setProblem('The terrain did not load. The list below is complete without it.');
      });
    return () => {
      cancelled = true;
    };
  }, [meta]);

  // Frame a city, or the whole map, once the view is ready to be moved.
  useEffect(() => {
    if (!ready || frame.n === 0) return;
    const target = cities.find((c) => c.name === frame.city);
    const now = view.current;
    handle.current?.show(target && now ? cityWindow(target, places, now.width / now.height) : null);
  }, [frame, ready, cities, places]);

  useEffect(() => {
    const where = scrollTo.current;
    scrollTo.current = null;
    // Filling the screen, the map and the card are both in view already.
    if (full) return;
    const behavior = reduced ? 'auto' : 'smooth';
    if (where === 'stage') stage.current?.scrollIntoView({ block: 'nearest', behavior });
    if (where === 'card' && window.matchMedia('(max-width: 1023px)').matches) {
      card.current?.scrollIntoView({ block: 'nearest', behavior });
    }
  }, [selectedId, frame, reduced, full]);

  const switchMode = (next: Mode) => {
    if (next === mode) return;
    readyNow.current = false;
    view.current = null;
    setReady(false);
    setMode(next);
  };
  const frameCity = (name: string | null) => setFrame((f) => ({ city: name, n: f.n + 1 }));
  const chooseCity = (name: string | null) => {
    setCity(name);
    frameCity(name);
  };
  const selectPlace = (id: string) => {
    scrollTo.current = 'card';
    setSelectedId(id);
  };
  const showOrg = (orgId: string) => {
    const place = places.find((p) => p.orgs.some((o) => o.id === orgId));
    if (!place) return;
    // Make sure a filter is not hiding the place we were asked to show.
    if (!liveIds.has(place.id)) setGroupIds([]);
    scrollTo.current = 'stage';
    setSelectedId(place.id);
    frameCity(place.city);
  };
  const toggleGroup = (id: string) => {
    const next = groupIds.includes(id) ? groupIds.filter((g) => g !== id) : [...groupIds, id];
    setGroupIds(next);
    const stillShown = selected?.orgs.some((o) => next.length === 0 || next.includes(groupOf(o).id));
    if (selected && !stillShown) setSelectedId(null);
  };
  const fall3d = useCallback(() => {
    setCan3d(false);
    readyNow.current = false;
    view.current = null;
    setReady(false);
    setMode('flat');
    setProblem('The 3D view is not available in this browser, so the flat map is shown.');
  }, []);

  const stageProps = heights
    ? { heights, meta, lines, reducedMotion: reduced, handle, onView }
    : null;

  return (
    <div>
      <div
        ref={shell}
        role={full ? 'dialog' : undefined}
        aria-modal={full || undefined}
        aria-label={full ? 'Front Range Health Map, full screen' : undefined}
        className={
          full
            ? 'fixed inset-0 z-[60] flex touch-none flex-col bg-canvas px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-[max(0.5rem,env(safe-area-inset-top))] sm:px-4'
            : undefined
        }
      >
        <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <div role="group" aria-label="Map view" className="inline-flex overflow-hidden rounded border border-forest">
            {(['3d', 'flat'] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={mode === m}
                disabled={m === '3d' && !can3d}
                onClick={() => switchMode(m)}
                className={`px-3 py-1.5 text-body-sm font-medium disabled:cursor-not-allowed disabled:opacity-50 ${focusRing} ${
                  mode === m ? 'bg-forest text-paper' : 'bg-white text-forest'
                }`}
              >
                {m === '3d' ? '3D relief' : 'Flat map'}
              </button>
            ))}
          </div>
          <div role="group" aria-label="Move the map" className="order-last inline-flex gap-1 sm:order-none">
            <button type="button" aria-label="Zoom in" className={tool} onClick={() => handle.current?.zoomBy(1.7)}>
              <Plus size={16} aria-hidden="true" />
            </button>
            <button type="button" aria-label="Zoom out" className={tool} onClick={() => handle.current?.zoomBy(1 / 1.7)}>
              <Minus size={16} aria-hidden="true" />
            </button>
            {mode === '3d' && (
              <>
                <button type="button" aria-label="Turn left" className={tool} onClick={() => handle.current?.turnBy(-Math.PI / 8)}>
                  <RotateCcw size={16} aria-hidden="true" />
                </button>
                <button type="button" aria-label="Turn right" className={tool} onClick={() => handle.current?.turnBy(Math.PI / 8)}>
                  <RotateCw size={16} aria-hidden="true" />
                </button>
                <button type="button" aria-label="Look from higher up" className={tool} onClick={() => handle.current?.tiltBy(-0.16)}>
                  <ChevronUp size={16} aria-hidden="true" />
                </button>
                <button type="button" aria-label="Look from lower down" className={tool} onClick={() => handle.current?.tiltBy(0.16)}>
                  <ChevronDown size={16} aria-hidden="true" />
                </button>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={() => chooseCity(null)}
            className={`text-body-sm font-medium text-forest underline underline-offset-4 hover:decoration-aspen ${focusRing}`}
          >
            Whole Front Range
          </button>
        </div>
        <p role="status" className={problem ? 'mb-3 text-body-sm text-slate' : 'sr-only'}>
          {problem}
        </p>

        <div className={full ? 'relative min-h-0 flex-1' : 'grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,3fr)]'}>
          <div
            ref={stage}
            role="group"
            aria-label="Map of the Front Range. The same organizations are listed as text below the map."
            className={`relative overflow-hidden border border-line bg-paper ${
              full ? 'h-full rounded-md' : 'h-[68vh] min-h-[440px] rounded-lg lg:h-[min(80vh,820px)]'
            }`}
          >
            <button
              type="button"
              aria-pressed={full}
              onClick={() => setFull((on) => !on)}
              className={`absolute left-3 top-3 z-30 inline-flex items-center gap-2 rounded border border-line bg-paper/95 px-3 py-2 text-body-sm font-medium text-forest shadow-sm hover:border-forest ${focusRing}`}
            >
              {full ? <Minimize2 size={16} aria-hidden="true" /> : <Maximize2 size={16} aria-hidden="true" />}
              {full ? 'Exit full screen' : 'Full screen'}
            </button>
            {stageProps && mode === '3d' && <Stage3D {...stageProps} onFail={fall3d} />}
            {stageProps && mode === 'flat' && <StageFlat {...stageProps} />}
            {!stageProps && !problem && (
              <p className="absolute inset-0 grid place-items-center text-body-sm text-stone">Loading the terrain</p>
            )}
            <noscript>
              <p className="absolute inset-0 grid place-items-center px-6 text-center text-body text-slate">
                The map needs JavaScript. Every organization on it is listed below.
              </p>
            </noscript>

            <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full">
              {cities.map((c) => (
                <g
                  key={c.name}
                  ref={setCityStem(c.name)}
                  className="invisible"
                  style={{ display: !detail && (cityCounts.get(c.name) ?? 0) > 0 ? undefined : 'none' }}
                >
                  <line stroke="#1F3A2E" strokeWidth="1.5" />
                  <circle r="3" fill="#1F3A2E" />
                </g>
              ))}
              {places.map((place) => (
                <g
                  key={place.id}
                  ref={setStemElement(place.id)}
                  className="invisible"
                  style={{ display: detail && liveIds.has(place.id) ? undefined : 'none' }}
                >
                  <line stroke="#1F3A2E" strokeWidth="1.5" />
                  <circle r="2.5" fill="#1F3A2E" />
                </g>
              ))}
            </svg>

            <div className="pointer-events-none absolute inset-0">
              {cities.map((c) => {
                const count = cityCounts.get(c.name) ?? 0;
                const size = Math.round(24 + 5 * Math.sqrt(count));
                return (
                  <div
                    key={c.name}
                    ref={setCityElement(c.name)}
                    hidden={detail || count === 0}
                    className="invisible absolute left-0 top-0"
                  >
                    <button
                      type="button"
                      onClick={() => chooseCity(c.name)}
                      aria-label={`${c.name}: ${count} ${count === 1 ? 'organization' : 'organizations'}. Zoom in.`}
                      className={`pointer-events-auto flex items-center gap-2 whitespace-nowrap rounded-full bg-paper pr-3 font-display text-body-sm font-medium text-forest shadow-md ring-1 ring-forest/20 hover:ring-2 hover:ring-forest ${focusRing}`}
                    >
                      <span
                        className="grid place-items-center rounded-full bg-forest font-mono text-body-sm text-paper"
                        style={{ width: size, height: size }}
                      >
                        {count}
                      </span>
                      {c.name}
                    </button>
                  </div>
                );
              })}
              {cities.map((c) => (
                <div
                  key={`name-${c.name}`}
                  ref={setCityLabel(c.name)}
                  hidden={!detail}
                  aria-hidden="true"
                  className="invisible absolute left-0 top-0"
                >
                  <span className="absolute -translate-x-1/2 whitespace-nowrap rounded bg-paper/85 px-1.5 py-0.5 font-mono text-[11px] uppercase tracking-[0.16em] text-forest">
                    {c.name}
                  </span>
                </div>
              ))}
              {places.map((place) => {
                const group = placeGroup(place);
                const isSelected = place.id === selectedId;
                const count = place.orgs.length;
                const name = count === 1 ? place.orgs[0].name : `${place.orgs[0].name} and ${count - 1} more at this place`;
                return (
                  <div
                    key={place.id}
                    ref={setPlaceElement(place.id)}
                    hidden={!detail || !liveIds.has(place.id)}
                    className={`invisible absolute left-0 top-0 ${isSelected ? 'z-20' : 'z-10 focus-within:z-30 hover:z-30'}`}
                  >
                    <button
                      type="button"
                      title={name}
                      aria-label={`${name}, ${place.city}`}
                      aria-pressed={isSelected}
                      onClick={() => selectPlace(place.id)}
                      className={`pointer-events-auto absolute grid place-items-center rounded-full border-2 shadow-md ${focusRing} ${
                        isSelected ? 'border-paper bg-forest' : 'border-forest bg-white hover:bg-bone'
                      }`}
                      style={{
                        width: CHIP_PX,
                        height: CHIP_PX,
                        marginLeft: -CHIP_PX / 2,
                        marginTop: -CHIP_PX / 2,
                        color: isSelected ? '#F7F3E8' : (group?.color ?? MIXED_COLOR),
                      }}
                    >
                      <Glyph shape={group ? group.shape : 'stack'} />
                      {count > 1 && (
                        <span className="absolute -right-2 -top-2 grid h-[18px] min-w-[18px] place-items-center rounded-full border border-paper bg-forest px-1 font-mono text-[10px] leading-none text-paper">
                          {count}
                        </span>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>

            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full border border-line bg-paper/90"
            >
              <div ref={compass} className="flex flex-col items-center gap-0.5 text-forest">
                <svg width="10" height="12" viewBox="0 0 10 12" fill="currentColor">
                  <path d="M5 0l5 12-5-3-5 3z" />
                </svg>
                <span className="font-mono text-[10px] leading-none">N</span>
              </div>
            </div>
            <ul className="pointer-events-none absolute bottom-3 left-3 space-y-1 rounded border border-line bg-paper/90 px-3 py-2 text-[12px] leading-tight text-slate">
              <li className="flex items-center gap-2">
                <span className="inline-block h-[3px] w-6" style={{ background: LINE_COLORS.i25 }} />
                Interstate 25
              </li>
              <li className="flex items-center gap-2">
                <span className="inline-block w-6 border-t-2 border-dashed" style={{ borderColor: LINE_COLORS.mountainFront }} />
                Where the mountains begin
              </li>
            </ul>
          </div>

          {mode === '3d' && !full && (
            <p className="-mt-3 text-body-sm text-stone lg:order-last lg:col-span-2">
              Drag to turn the model. Press it first, then scroll or pinch to zoom, or use the buttons above.
            </p>
          )}

          <aside
            aria-label="Selected place and filters"
            className={
              !full
                ? 'space-y-6 lg:max-h-[min(80vh,820px)] lg:overflow-y-auto lg:pr-1'
                : selected
                  ? 'absolute inset-x-2 bottom-2 z-40 max-h-[52%] touch-pan-y overflow-y-auto overscroll-contain rounded-lg shadow-xl sm:inset-x-auto sm:bottom-auto sm:right-3 sm:top-[4.25rem] sm:max-h-[calc(100%-5rem)] sm:w-[380px]'
                  : 'hidden'
            }
          >
            <div ref={card} className="rounded-lg border border-line bg-paper p-5">
              {selected ? (
                <PlaceCard place={selected} data={data} onSelectOrg={showOrg} onClose={() => setSelectedId(null)} />
              ) : (
                <p className="text-body text-slate">
                  Select a city to zoom in, then a marker to see who is there. Each one comes with an address and
                  coordinates you can copy.
                </p>
              )}
            </div>

            <div className={full ? 'hidden' : undefined}>
              <div className={label}>City</div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" aria-pressed={city === null} onClick={() => chooseCity(null)} className={chip(city === null)}>
                  All
                </button>
                {cities.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    aria-pressed={city === c.name}
                    onClick={() => chooseCity(city === c.name ? null : c.name)}
                    className={chip(city === c.name)}
                  >
                    {c.name}
                    <span className="font-mono text-[11px] opacity-80">{cityCounts.get(c.name) ?? 0}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className={full ? 'hidden' : undefined}>
              <div className={label}>Kind of organization</div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" aria-pressed={groupIds.length === 0} onClick={() => setGroupIds([])} className={chip(groupIds.length === 0)}>
                  All
                </button>
                {GROUPS.map((group) => {
                  const on = groupIds.includes(group.id);
                  return (
                    <button key={group.id} type="button" aria-pressed={on} onClick={() => toggleGroup(group.id)} className={chip(on)}>
                      <span style={{ color: on ? '#F7F3E8' : group.color }}>
                        <Glyph shape={group.shape} size={12} />
                      </span>
                      {group.label}
                    </button>
                  );
                })}
              </div>
              <p className="mt-3 flex items-center gap-2 text-body-sm text-stone">
                <span style={{ color: MIXED_COLOR }}>
                  <Glyph shape="stack" size={12} />
                </span>
                Several kinds at one address
              </p>
            </div>
          </aside>
        </div>
      </div>

      <section aria-labelledby="map-list" className="mt-16">
        <h2 id="map-list" className="font-display text-h3 font-medium text-forest">
          The list
        </h2>
        <p role="status" className="mb-8 mt-2 text-body text-stone">
          {listed.length} {listed.length === 1 ? 'organization' : 'organizations'}
          {city ? ` in ${city}` : ''}
          {groupIds.length > 0 ? ', filtered by kind' : ''}.
        </p>
        <OrgList orgs={listed} onShow={showOrg} />
      </section>
    </div>
  );
}
