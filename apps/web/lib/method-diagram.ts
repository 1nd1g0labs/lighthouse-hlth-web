// The words of the method figure on the readout page.
//
// The figure is a summary of content/readouts/colorado-medicaid-directory/method.md
// and adds no fact. Every item carries, as `source`, the sentence of the method it
// rests on. A test fails when the method no longer says it.

export type Actor = 'state' | 'lighthouse' | 'office';

export const ACTORS: Record<Actor, { name: string; role: string }> = {
  state: { name: "The state's search", role: "Colorado's public provider search" },
  lighthouse: { name: 'Lighthouse HLTH', role: 'Searches, calls and counts' },
  office: { name: 'The office', role: 'A practice the search lists' },
};

/** A fork in a step: a plain question and what happens when the answer is yes. */
export interface Branch {
  when: string;
  then: string;
  /** True when this fork takes the listing out of the count. */
  exit?: boolean;
  source: string;
}

/** One of the three questions that produce the published figures. */
export interface Gate {
  question: string;
  /** What counts as a yes. */
  counts: string;
  source: string;
}

export interface Step {
  n: number;
  from: Actor;
  to: Actor;
  title: string;
  detail: string;
  /** What comes back along the same line. */
  reply?: string;
  branches?: Branch[];
  gates?: Gate[];
  aside?: string;
  sources: string[];
}

export const STEPS: Step[] = [
  {
    n: 1,
    from: 'lighthouse',
    to: 'state',
    title: 'Run 40 searches',
    detail:
      'Ten ZIP codes, four kinds of care, with "Accepting New Patients" checked. The same searches in the same order every month.',
    reply: 'A list of offices for each search',
    sources: [
      'In each ZIP code we run four searches, one for each kind of care. That is 40 searches a month.',
      'We search from ten ZIP codes, the same ten every month:',
      '"Accepting New Patients": checked',
      'The searches are run in a fixed order',
    ],
  },
  {
    n: 2,
    from: 'lighthouse',
    to: 'lighthouse',
    title: 'Take one listing from each list',
    detail: "Nobody picks the office. The listing is the one at the month's position, from 1 to 10.",
    branches: [
      {
        when: "List shorter than the month's position?",
        then: 'Widen the radius: 10, 30, 50, then 100 miles.',
        source:
          "If the list is shorter than the month's position, widen the radius in steps (10, 30, 50, 100 miles) until the list is long enough or the radius reaches 100 miles.",
      },
      {
        when: 'Office already drawn, this month or in the two months before?',
        then: 'Move to the next listing down.',
        source:
          "If that listing's phone number was already drawn, this month or in the two months before, move to the next listing down, going back to the top after the last one.",
      },
      {
        when: 'Nothing listed within 100 miles, or only offices already drawn?',
        then: 'Reported on its own line and left out of the count.',
        exit: true,
        source:
          'Two kinds of search are left out of the count, and each is reported on its own line: searches that found no listing within 100 miles, and searches where every listing within 100 miles was an office already drawn.',
      },
    ],
    sources: [
      'Nobody picks the office. Each search gives at most one listing, chosen by its place in the results.',
      'Every month has a position from 1 to 10.',
    ],
  },
  {
    n: 3,
    from: 'lighthouse',
    to: 'lighthouse',
    title: 'Check the listing against the national provider registry',
    detail: 'For our own notes. Not published.',
    sources: [
      'Before any call, each listing is checked against the national provider registry. That check is for our own notes and is not published.',
    ],
  },
  {
    n: 4,
    from: 'lighthouse',
    to: 'office',
    title: 'Make one short call',
    detail: 'The caller says who they are and why they are calling. Nobody poses as a patient.',
    branches: [
      {
        when: 'Nobody answers?',
        then: 'One more try on a different day. Two attempts at most.',
        source: 'If nobody answers, we try once more on a different day. That is two attempts at most.',
      },
      {
        when: 'Still no person on the line?',
        then: 'Voicemail or a phone menu counts as not answered.',
        exit: true,
        source: 'Voicemail, or a phone menu that never reaches a person, counts as not answered.',
      },
    ],
    sources: [
      'Each office gets one short call.',
      'The caller says who they are and why they are calling. Nobody poses as a patient.',
    ],
  },
  {
    n: 5,
    from: 'office',
    to: 'lighthouse',
    title: 'Three questions decide the figures',
    detail: 'Every office is asked the same questions.',
    gates: [
      {
        question: 'The state lists [name] at this office. Is that right?',
        counts: 'Yes: the provider or practice named in the listing is at that office.',
        source: 'The person said the provider or practice named in the listing is at that office.',
      },
      {
        question: 'Do you accept Health First Colorado?',
        counts: 'A plain yes. "Not sure" does not count.',
        source: '**Said they accept Health First Colorado.** A plain yes. "Not sure" does not count.',
      },
      {
        question: 'Are you taking new Health First Colorado patients right now?',
        counts: 'A plain yes. A waitlist does not count, and neither does "not sure".',
        source: 'A plain yes. A waitlist does not count, and neither does "not sure".',
      },
    ],
    aside:
      'Two more questions help us learn how offices keep listings current. They are not part of the figures.',
    sources: [
      'Every office is asked the same five questions:',
      'The first three questions produce the published figures. The last two help us learn how offices keep listings current.',
    ],
  },
  {
    n: 6,
    from: 'lighthouse',
    to: 'lighthouse',
    title: 'Count, and publish counts only',
    detail: 'Counts and percentages only. We never publish the name of an office, a clinic or a clinician.',
    sources: [
      'Counts and percentages only. We never publish the name of an office, a clinic or a clinician.',
    ],
  },
];

/** The four lines of a readout, in the method's own words. */
export const PUBLISHED = {
  title: 'The four lines of every readout',
  lines: [
    'Answered within two calls',
    'Confirmed the listed provider at that office',
    'Said they accept Health First Colorado',
    'Said they are taking new Medicaid patients',
  ],
  rule: 'Each line counts only the offices that said yes on every line above it.',
  range: 'The last line comes with a likely range, because 40 listings is a small sample.',
  sources: [
    'Each line counts only the offices that said yes on every line above it.',
    'The **likely range** beside the last line shows how far a sample this small can be from the truth.',
  ],
};

export interface Fact {
  text: string;
  source: string;
}

/** What does not change from one month to the next. */
export const HELD: Fact[] = [
  {
    text: 'The same 40 searches, from the same ten ZIP codes.',
    source: 'We search from ten ZIP codes, the same ten every month:',
  },
  { text: 'Nobody picks the office.', source: 'Nobody picks the office.' },
  { text: 'Two call attempts at most.', source: 'That is two attempts at most.' },
  {
    text: 'No office is called twice in three months.',
    source: 'No office is called twice in three months.',
  },
  {
    text: 'No office, clinic or clinician is named.',
    source: 'We never publish the name of an office, a clinic or a clinician.',
  },
];

/** A copy of the figure passed around on its own has to say what it leaves out. */
export const LIMITS: Fact[] = [
  {
    text: 'About 40 listings a month, not the whole directory.',
    source: 'It is about 40 listings a month, not the whole directory.',
  },
  {
    text: "One moment in time. An office's answer can change the next day.",
    source: "It is one moment in time. A listing, or an office's answer, can change the next day.",
  },
  {
    text: 'Offices answer for themselves. We do not test whether a new patient can get an appointment.',
    source: 'Offices answer for themselves. We do not test whether a new patient can get an appointment.',
  },
  {
    text: 'Four kinds of care in ten ZIP codes. Not a statewide average.',
    source: 'It covers four kinds of care in ten ZIP codes. It is not a statewide average',
  },
  {
    text: 'How any one office answered. A figure that would show it is held back.',
    source: 'we hold back any figure that would show how a single office answered.',
  },
];

/** The few words of the figure that are labels, not statements about the method. */
export const LABELS = {
  caption: 'How the Colorado Medicaid Directory Readout is made, step by step.',
  yes: 'yes',
  ofThose: 'of those',
  held: 'The same every month',
  limits: 'What the readout does not show',
  full: 'The method in full',
};
