/**
 * The Colorado Claims Data Guide: a list of the free public tools built on
 * Colorado's All Payer Claims Database, each with the page it was read from
 * and the date it was read. The entries live in guide.json.
 */

export type Method =
  | { kind: 'document'; url: string }
  | { kind: 'on-page' | 'none'; note: string };

export type Download = 'request-form' | 'files' | 'none';

export interface Tool {
  id: string;
  /** The tool's name as its publisher writes it. */
  name: string;
  url: string;
  /** The question the tool answers, in our words. */
  answers: string;
  /** Which claims and years it draws on, only as far as its page says. */
  rests_on: string;
  method: Method;
  download: Download;
  download_note?: string;
  /** The page every field above was read from. */
  source: string;
  /** The day that page was read, as YYYY-MM-DD. */
  read_on: string;
}

export interface SourcedLine {
  text: string;
  source: string;
}

export interface Guide {
  publisher: { name: string; short: string; url: string };
  tools: Tool[];
  database: { claim: SourcedLine; missing: SourcedLine[] };
}

/** Where the publisher keeps its tool pages, its site and its documents. */
const TOOL_PAGES = 'https://civhc.org/public-data/';
const PUBLISHER_SITE = 'https://civhc.org/';
const METHOD_FILES = 'https://e1.nmcdn.io/assets/civhc/';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const DOWNLOADS: Record<Download, string> = {
  'request-form': "By request form on the publisher's site",
  files: "Files linked on the tool's page",
  none: "None offered on the tool's page",
};

function isDate(iso: unknown): iso is string {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const [year, month, day] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

const filled = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;
const under = (value: unknown, prefix: string) => filled(value) && value.startsWith(prefix);

/** "2027-01-01" as "January 1, 2027", with no time zone in play. */
export function longDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  return `${MONTHS[month - 1]} ${day}, ${year}`;
}

/** How a tool's data can be had, in one of three fixed wordings. */
export function downloadText(tool: Pick<Tool, 'download' | 'download_note'>): string {
  const note = tool.download_note ? ` (${tool.download_note})` : '';
  return `${DOWNLOADS[tool.download]}${note}.`;
}

/**
 * Everything wrong with the guide, one line per fault. An entry with a field
 * missing, or an address off the publisher's own pages, is a fault: the page
 * refuses to build while this returns anything.
 */
export function problems(guide: Guide): string[] {
  const found: string[] = [];
  const seen = new Set<string>();
  for (const tool of guide.tools ?? []) {
    const id = filled(tool.id) ? tool.id : '(no id)';
    const fault = (what: string) => found.push(`${id}: ${what}`);
    if (seen.has(id)) fault('id used twice');
    seen.add(id);
    if (!filled(tool.name)) fault('no name');
    if (!filled(tool.answers)) fault('no description');
    if (!filled(tool.rests_on)) fault('nothing on what it rests on');
    if (!under(tool.url, TOOL_PAGES)) fault("address is not one of the publisher's tool pages");
    if (!under(tool.source, TOOL_PAGES)) fault("source is not one of the publisher's tool pages");
    if (!isDate(tool.read_on)) fault('no valid read date');
    if (!(tool.download in DOWNLOADS)) fault('download is not one of the three fixed values');
    const method = tool.method as { kind?: string; url?: unknown; note?: unknown } | undefined;
    if (method?.kind === 'document') {
      if (!under(method.url, METHOD_FILES)) fault("method document is not on the publisher's file host");
    } else if (method?.kind === 'on-page' || method?.kind === 'none') {
      if (!filled(method.note)) fault('no note on where the method is');
      if ('url' in method) fault('a method address without a document');
    } else {
      fault('no method');
    }
  }
  if (!under(guide.publisher?.url, PUBLISHER_SITE)) found.push('publisher: address is not on its own site');
  for (const line of [guide.database?.claim, ...(guide.database?.missing ?? [])]) {
    if (!filled(line?.text) || !under(line?.source, PUBLISHER_SITE)) {
      found.push(`database: a line without a source on the publisher's site (${line?.text ?? 'no text'})`);
    }
  }
  return found;
}
