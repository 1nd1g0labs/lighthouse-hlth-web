import Link from 'next/link';
import type { Metadata } from 'next';
import { Section } from '@/components/section';
import { Markdown } from '@/components/markdown';
import { MethodDiagram } from '@/components/method-diagram';
import { LABELS } from '@/lib/method-diagram';
import { FIRST_READOUT, getAllIssues, getMethod, monthLabel } from '@/lib/readouts';

const SITE_URL = 'https://www.lighthousehlth.com';
const TITLE = 'Colorado Medicaid Directory Readout';

export function generateMetadata(): Metadata {
  // Until the first issue is out, the description must not read as if a call has been made.
  const description =
    getAllIssues().length > 0
      ? "A monthly readout on Colorado's public Medicaid provider search: about 40 listings, checked by phone, counts only."
      : "A monthly readout on Colorado's public Medicaid provider search, starting with January 2027: about 40 listings, each office phoned, counts only.";
  const url = `${SITE_URL}/colorado-medicaid-directory`;

  return {
    title: TITLE,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: TITLE,
      description,
      url,
      siteName: 'Lighthouse HLTH',
      type: 'website',
    },
  };
}

const eyebrow =
  'font-mono text-[11px] uppercase tracking-[0.16em] text-stone';

export default function ReadoutPage() {
  const [latest, ...earlier] = getAllIssues();
  const method = getMethod();

  return (
    <Section className="bg-canvas">
      <article className="mx-auto max-w-3xl">
        <header className="mb-10 border-b border-line pb-6">
          <div className={eyebrow}>Colorado · Medicaid provider search</div>
          <h1 className="mt-3 font-display text-h2 font-medium text-forest">
            {TITLE}
          </h1>
          <p className="mt-4 text-body-lg text-stone">
            When the state&apos;s search shows a provider as accepting new
            patients, how often does that office say it is taking new Medicaid
            patients?
          </p>
        </header>

        {latest ? (
          <section aria-labelledby="latest-readout" className="mb-14">
            <div className={eyebrow}>
              Latest readout{latest.date ? ` · ${latest.date}` : ''}
            </div>
            <h2
              id="latest-readout"
              className="mt-2 font-display text-h3 font-medium text-forest"
            >
              {latest.title}
            </h2>
            {latest.excerpt && (
              <p className="mt-3 mb-6 text-body-lg text-stone">
                {latest.excerpt}
              </p>
            )}
            <Markdown nested>{latest.content}</Markdown>
            {/* This page changes every month. A figure quoted from it needs an address that does not. */}
            <p className="mt-8 text-body text-slate">
              <Link
                href={`/colorado-medicaid-directory/${latest.month}`}
                className="text-forest underline decoration-aspen decoration-2 underline-offset-4 hover:decoration-forest"
              >
                Permanent link to the {monthLabel(latest.month)} readout
              </Link>
            </p>
          </section>
        ) : (
          <p className="mb-14 text-body-lg text-slate">{FIRST_READOUT}</p>
        )}

        <section
          id="method"
          aria-labelledby="method-heading"
          className="scroll-mt-24 border-t border-line pt-10"
        >
          <h2
            id="method-heading"
            className="mb-6 font-display text-h3 font-medium text-forest"
          >
            How the readout is made
          </h2>
          {/* The picture first. The words below it stay the reference. */}
          <MethodDiagram className="lg:-mx-24" />
          <p className={`${eyebrow} mb-2 mt-14 border-t border-line pt-8`}>
            {LABELS.full}
          </p>
          <Markdown nested>{method}</Markdown>
        </section>

        {earlier.length > 0 && (
          <section
            aria-labelledby="earlier-readouts"
            className="mt-14 border-t border-line pt-10"
          >
            <h2
              id="earlier-readouts"
              className="mb-4 font-display text-h3 font-medium text-forest"
            >
              Earlier readouts
            </h2>
            <ul className="space-y-2 text-body text-slate">
              {earlier.map((issue) => (
                <li key={issue.month}>
                  <Link
                    href={`/colorado-medicaid-directory/${issue.month}`}
                    className="text-forest underline decoration-aspen decoration-2 underline-offset-4 hover:decoration-forest"
                  >
                    {monthLabel(issue.month)}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </article>
    </Section>
  );
}
