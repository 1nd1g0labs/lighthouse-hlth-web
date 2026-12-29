import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';

const READOUT_DIR = path.join(
  process.cwd(),
  'content/readouts/colorado-medicaid-directory'
);

// One file per month, named for the month it covers: 2027-01.mdx
const ISSUE_FILE = /^(\d{4}-(?:0[1-9]|1[0-2]))\.mdx$/;

// Text the issue template carries until someone replaces it. An issue that
// still holds any of it is unfinished and must not build.
const TEMPLATE_PLACEHOLDERS = [
  'PASTE THE MONTH BLOCK',
  'TWO OR THREE PLAIN SENTENCES',
  'MONTH YEAR',
  'YYYY-MM-DD',
  'CONFIRMED of DRAWN',
];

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

function readIssue(month: string): ReadoutIssue {
  const filename = `${month}.mdx`;
  const raw = fs.readFileSync(path.join(READOUT_DIR, filename), 'utf-8');
  const leftover = TEMPLATE_PLACEHOLDERS.find((text) => raw.includes(text));
  if (leftover) {
    throw new Error(
      `${filename} still holds template text ("${leftover}"). Replace every placeholder before building.`
    );
  }
  const { data, content } = matter(raw);

  return {
    month,
    title:
      data.title ?? `Colorado Medicaid directory readout: ${monthLabel(month)}`,
    date: asDateText(data.date),
    excerpt: data.excerpt ?? '',
    description: data.description,
    readTime: data.readTime,
    tags: data.tags,
    keywords: data.keywords,
    content,
  };
}

// Newest month first.
export function getAllIssues(): ReadoutIssue[] {
  if (!fs.existsSync(READOUT_DIR)) return [];

  return fs
    .readdirSync(READOUT_DIR)
    .map((filename) => ISSUE_FILE.exec(filename)?.[1])
    .filter((month): month is string => Boolean(month))
    .sort((a, b) => b.localeCompare(a))
    .map(readIssue);
}

export function getIssue(month: string): ReadoutIssue | undefined {
  return getAllIssues().find((issue) => issue.month === month);
}

// The method text without its own top heading. The page supplies the heading.
export function getMethod(): string {
  const raw = fs.readFileSync(path.join(READOUT_DIR, 'method.md'), 'utf-8');
  return raw.replace(/^# .*\n+/, '');
}
