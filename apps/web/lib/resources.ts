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
    title: 'Colorado Medicaid Directory Readout',
    kind: 'Monthly readout · Free',
    blurb:
      "When the state's search shows a provider as accepting new patients, how often does that office say it is taking new Medicaid patients?",
    href: '/colorado-medicaid-directory',
    linkLabel: 'Read the readout',
  },
  {
    slug: 'clinicarbon',
    title: 'CliniCarbon',
    kind: 'Reference workbook · $750 a year',
    blurb:
      '1,413 audit-ready emission factors for healthcare carbon accounting, each traced to its source.',
    href: '/carbon',
    linkLabel: 'See the workbook',
  },
  {
    slug: 'vital-signs',
    title: 'Vital Signs',
    kind: 'Hospital climate audit · Free',
    blurb:
      'A six-step audit for Colorado hospitals, scored against the levers with clinical and energy evidence behind them.',
    href: '/audit',
    linkLabel: 'Start the audit',
  },
  {
    slug: 'colorado-playbook',
    title: 'Colorado Playbook',
    kind: 'State guide',
    blurb:
      'Regulatory compliance, wildfire resilience and incentive stacking for Colorado health systems.',
    href: '/colorado-playbook',
    linkLabel: 'Open the playbook',
  },
];
