import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';

const READOUT_DIR = path.join(
  process.cwd(),
  'content/readouts/colorado-medicaid-directory'
);

// One file per month, named for the month it covers: 2027-01.mdx
const ISSUE_FILE = /^(\d{4}-(?:0[1-9]|1[0-2]))\.mdx$/;

const METHOD_FILE = 'method.md';

// The issue template writes everything a person must replace in capitals.
// A finished issue holds none of these words and no two words in capitals in
// a row. The second rule also stops two acronyms side by side: reword those.
const TEMPLATE_WORD = /\b(?:MONTH|YEAR|YYYY|MM-DD|CONFIRMED|DRAWN)\b/;
const CAPITALS_RUN = /\b[A-Z]{2,}[,.]?\s+[A-Z]{2,}\b/;

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** Shown wherever the readout is named before its first issue exists. */
export const FIRST_READOUT = 'The first readout covers January 2027.';

export interface ReadoutIssue {
  month: string;
  title: string;
  date: string;
  excerpt: string;
  description?: string;
  readTime?: string;
  tags?: string[];
  keywords?: string[];
  content: string;
}

// "2027-01" becomes "January 2027".
export function monthLabel(month: string): string {
  const [year, number] = month.split('-');
  return `${MONTH_NAMES[Number(number) - 1]} ${year}`;
}

function asDateText(value: unknown): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return value ? String(value) : '';
}

function refuse(filename: string, problem: string): never {
  throw new Error(`${filename}: ${problem}`);
}

function isRealDay(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const parsed = new Date(`${text}T00:00:00Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === text
  );
}

// The heading of the first "## " section with nothing under it, if any.
function emptySection(content: string): string | undefined {
  const parts = content.split(/^##\s+(.*)$/m);
  for (let i = 1; i < parts.length; i += 2) {
    if (!parts[i + 1].trim()) return parts[i].trim();
  }
  return undefined;
}

// The first line of the month block that prints none or all of its group as a
// plain count, if any. The draw can be repeated, so such a line would show how
// each office called had answered. The tally prints "at most 1" or "at least".
function plainNoneOrAll(content: string, drawn: number): string | undefined {
  const block = content.split(/^## (?!By specialty)/m)[0];
  for (const line of block.split('\n')) {
    const pooled = /(\d+) of (\d+) said they are taking new Medicaid patients/.exec(line);
    const monthly = /^- (\d+) /.exec(line);
    if (!pooled && !monthly) continue;
    const part = Number((pooled ?? monthly)![1]);
    const whole = pooled ? Number(pooled[2]) : drawn;
    if (part === 0 || part === whole) return line.trim();
  }
  return undefined;
}

// An issue is refused, and the build stops, unless its parts agree with each
// other: the month in the file name, the title, the publication date, the
// month block pasted from readout.md, and the figures in the excerpt.
function readIssue(dir: string, month: string): ReadoutIssue {
  const filename = `${month}.mdx`;
  const raw = fs.readFileSync(path.join(dir, filename), 'utf-8');
  const leftover = TEMPLATE_WORD.exec(raw) ?? CAPITALS_RUN.exec(raw);
  if (leftover) {
    refuse(
      filename,
      `template text is still in the file ("${leftover[0]}"). Replace every placeholder. Two words in capitals in a row also stop the build, so reword those.`
    );
  }
  const { data, content } = matter(raw);

  const label = monthLabel(month);
  const title = String(
    data.title ?? `Colorado Medicaid directory readout: ${label}`
  );
  if (!title.endsWith(label)) {
    refuse(
      filename,
      `the title must end with "${label}", the month in the file name. It is "${title}".`
    );
  }

  const date = asDateText(data.date);
  if (!isRealDay(date) || date < `${month}-01`) {
    refuse(
      filename,
      `the date must be the publication date as YYYY-MM-DD, on or after ${month}-01. It is "${date}".`
    );
  }

  const drawn = /^Of (\d+) listings /.exec(content.trimStart())?.[1];
  // The last line is a count, or a range when the count is none or all.
  const confirmed =
    /^- (\d+|at most 1|at least \d+) said they are taking new Medicaid patients/m.exec(
      content
    )?.[1];
  if (!drawn || !confirmed) {
    refuse(
      filename,
      'the body must start with the month block from readout.md, from "Of 40 listings ..." down to "- 12 said they are taking new Medicaid patients ...".'
    );
  }

  const plain = plainNoneOrAll(content, Number(drawn));
  if (plain) {
    refuse(
      filename,
      `"${plain}" shows none or all as a plain count. The method prints those as "at most 1" or "at least". Run the tally again and paste its month block.`
    );
  }

  // The excerpt opens a sentence, so its first letter may be a capital.
  const excerpt = String(data.excerpt ?? '');
  const opening = excerpt.charAt(0).toLowerCase() + excerpt.slice(1);
  if (!opening.startsWith(`${confirmed} of ${drawn} `)) {
    refuse(
      filename,
      `the excerpt must begin "${confirmed} of ${drawn}", the figures in the month block. It is "${excerpt}".`
    );
  }

  const empty = emptySection(content);
  if (empty) refuse(filename, `the section "${empty}" is empty.`);

  return {
    month,
    title,
    date,
    excerpt,
    description: data.description,
    readTime: data.readTime,
    tags: data.tags,
    keywords: data.keywords,
    content,
  };
}

// Newest month first. Any file in the folder that is not the method, not
// hidden, and not named for a month stops the build, so a misnamed issue
// cannot go missing without a word.
export function getAllIssues(dir: string = READOUT_DIR): ReadoutIssue[] {
  if (!fs.existsSync(dir)) return [];

  const months: string[] = [];
  for (const name of fs.readdirSync(dir)) {
    if (name.startsWith('.') || name === METHOD_FILE) continue;
    const month = ISSUE_FILE.exec(name)?.[1];
    if (!month) {
      throw new Error(
        `"${name}" in ${path.basename(dir)} is not an issue file. Issues are named for the month they cover, like 2027-01.mdx. Rename it or move it out of the folder.`
      );
    }
    months.push(month);
  }

  return months
    .sort((a, b) => b.localeCompare(a))
    .map((month) => readIssue(dir, month));
}

export function getIssue(
  month: string,
  dir: string = READOUT_DIR
): ReadoutIssue | undefined {
  return getAllIssues(dir).find((issue) => issue.month === month);
}

// The method text without its own top heading. The page supplies the heading.
export function getMethod(dir: string = READOUT_DIR): string {
  const raw = fs.readFileSync(path.join(dir, METHOD_FILE), 'utf-8');
  return raw.replace(/^# .*\n+/, '');
}
