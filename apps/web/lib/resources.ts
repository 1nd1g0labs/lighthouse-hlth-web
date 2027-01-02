/**
 * The resources Lighthouse HLTH publishes. The home page shows them as equal
 * cards in this order, so every entry carries the same fields.
 */
export interface Resource {
  slug: string;
  title: string;
  /** What it is and what it costs, in a few words. */
  kind: string;
  blurb: string;
  href: string;
  linkLabel: string;
}

export const resources: Resource[] = [
  {
    slug: 'colorado-medicaid-directory',
    title: 'Colorado Medicaid Directory Check',
    kind: 'Monthly check · Free',
    blurb:
      "When the state's search shows a provider as accepting new patients, how often does that office say it is taking new Medicaid patients?",
    href: '/colorado-medicaid-directory',
    linkLabel: 'See the Directory Check',
  },
  {
    slug: 'clinicarbon',
    title: 'CliniCarbon',
    kind: 'Workbook · From $750 a year',
    blurb:
      '1,413 audit-ready emission factors for healthcare carbon accounting, each traced to its source.',
    href: '/carbon',
    linkLabel: 'See the workbook',
  },
  {
    slug: 'front-range-health-map',
    title: 'Front Range Health Map',
    kind: 'Map · Free',
    blurb:
      "Health organizations along Colorado's Front Range on a relief map you can turn and zoom, each with a link, an address and coordinates to copy.",
    href: '/front-range-health-map',
    linkLabel: 'Open the map',
  },
  {
    slug: 'colorado-claims-data',
    title: 'Colorado Claims Data Guide',
    kind: 'Guide · Free',
    blurb:
      "The free public tools built on Colorado's claims database, in one place: what each one answers and where its method is written down.",
    href: '/colorado-claims-data',
    linkLabel: 'See the guide',
  },
  {
    slug: 'colorado-health-insurance',
    title: 'Health insurance in Colorado',
    kind: 'Explainer · Free',
    blurb:
      "How to find, vet and use health insurance in Colorado, with a simulator that shows what a plan's terms cost by month.",
    href: '/colorado-health-insurance',
    linkLabel: 'Open the explainer',
  },
  {
    slug: 'vital-signs',
    title: 'Vital Signs',
    kind: 'Hospital climate audit · Free',
    blurb: 'A six-step audit for Colorado hospitals, scored across five dimensions.',
    href: '/audit',
    linkLabel: 'Start the audit',
  },
];

/** How wide a card sits in the home page grid. */
export type CardSpan = 'half' | 'third' | 'thirdLast';

/**
 * Cards sit two to a row. With an odd number the last three share a row, so
 * none is left alone. 'thirdLast' is the final card of such a row: where the
 * grid has only two columns it fills the row by itself.
 */
export function cardSpan(index: number, count: number): CardSpan {
  if (count % 2 === 0 || index < count - 3) return 'half';
  return index === count - 1 ? 'thirdLast' : 'third';
}
