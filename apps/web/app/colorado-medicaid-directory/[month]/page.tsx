import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Section } from '@/components/section';
import { Markdown } from '@/components/markdown';
import { getAllIssues, getIssue } from '@/lib/readouts';

const SITE_URL = 'https://www.lighthousehlth.com';

// Only months that have an issue file exist. Anything else is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return getAllIssues().map((issue) => ({ month: issue.month }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ month: string }>;
}): Promise<Metadata> {
  const { month } = await params;
  const issue = getIssue(month);
  if (!issue) return {};

  const description = issue.description ?? issue.excerpt;
  const url = `${SITE_URL}/colorado-medicaid-directory/${issue.month}`;

  return {
    title: issue.title,
    description,
    keywords: issue.keywords,
    alternates: { canonical: url },
    openGraph: {
      title: issue.title,
      description,
      url,
      siteName: 'Lighthouse HLTH',
      type: 'article',
      publishedTime: issue.date || undefined,
    },
  };
}

const link =
  'text-forest underline decoration-aspen decoration-2 underline-offset-4 hover:decoration-forest';

export default async function ReadoutIssuePage({
  params,
}: {
  params: Promise<{ month: string }>;
}) {
  const { month } = await params;
  const issue = getIssue(month);
  if (!issue) notFound();

  return (
    <Section className="bg-canvas">
      <article className="mx-auto max-w-3xl">
        <header className="mb-8 border-b border-line pb-6">
          <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-stone">
            Medicaid Directory Check
            {issue.date ? ` · ${issue.date}` : ''}
            {issue.readTime ? ` · ${issue.readTime}` : ''}
          </div>
          <h1 className="mt-3 font-display text-h2 font-medium text-forest">
            {issue.title}
          </h1>
          {issue.excerpt && (
            <p className="mt-4 text-body-lg text-stone">{issue.excerpt}</p>
          )}
        </header>

        <Markdown>{issue.content}</Markdown>

        <nav
          aria-label="Directory Check pages"
          className="mt-12 flex flex-col gap-3 border-t border-line pt-6 text-body text-slate sm:flex-row sm:gap-8"
        >
          <Link href="/colorado-medicaid-directory#method" className={link}>
            How the check is made
          </Link>
          <Link href="/colorado-medicaid-directory" className={link}>
            All checks
          </Link>
        </nav>
      </article>
    </Section>
  );
}
