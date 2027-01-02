import type { Metadata } from 'next';
import { AsOf } from '@/components/as-of';
import { Section } from '@/components/section';
import { downloadText, longDate, problems } from '@/lib/claims-data/guide';
import type { Guide } from '@/lib/claims-data/guide';
import guideData from '@/lib/claims-data/guide.json';

const SITE_URL = 'https://www.lighthousehlth.com';
const TITLE = 'Colorado Claims Data Guide';
const DESCRIPTION =
  "A plain guide to the free public tools built on Colorado's All Payer Claims Database: what each one answers, what it rests on, and where its method is written down.";
const url = `${SITE_URL}/colorado-claims-data`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: url },
  openGraph: { title: TITLE, description: DESCRIPTION, url, siteName: 'Lighthouse HLTH', type: 'website' },
};

const guide = guideData as unknown as Guide;

// An entry with a field missing does not get published: the build stops here.
const issues = problems(guide);
if (issues.length > 0) throw new Error(`Colorado Claims Data Guide: ${issues.join('; ')}`);

const label = 'font-mono text-[11px] uppercase tracking-[0.16em] text-stone';
const link = 'text-forest underline decoration-aspen decoration-2 underline-offset-4 hover:decoration-forest';

/** An address as a reader would say it: no scheme, no trailing slash. */
const shown = (address: string) => address.replace(/^https:\/\//, '').replace(/\/$/, '');

function Outside({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={link}>
      {children}
    </a>
  );
}

function Cite({ href }: { href: string }) {
  return (
    <span className="text-body-sm text-stone">
      (Source: <Outside href={href}>{shown(href)}</Outside>)
    </span>
  );
}

export default function ColoradoClaimsDataPage() {
  const { publisher, database } = guide;

  return (
    <Section className="bg-canvas">
      <header className="max-w-3xl">
        <h1 className="font-display text-h2 font-medium text-forest">{TITLE}</h1>
        <p className="mt-4 text-body-lg text-stone">
          Colorado has an all payer claims database. Insurers send their claims to one place, and the nonprofit that
          runs it, the {publisher.name} ({publisher.short}), publishes free tools built on it. Those tools sit on
          separate pages, each with its own method. This guide lists them in one place, says what question each one
          answers, and shows where every line came from.
        </p>
        <p className="mt-4 text-body text-slate">
          Lighthouse HLTH does not hold, license or publish this data, and is not affiliated with or endorsed by CIVHC.
          Every link below goes to the publisher&apos;s own pages and documents.
        </p>
        <AsOf
          asOf="January 1, 2027, the date each source was read"
          next="April 2027, when each source is read again"
          className="mt-4"
        />
      </header>

      <section aria-labelledby="tools" className="mt-16">
        <h2 id="tools" className="font-display text-h3 font-medium text-forest">
          The free tools, one by one
        </h2>
        <ul className="mt-8 border-b border-line">
          {guide.tools.map((tool) => (
            <li key={tool.id} className="grid gap-x-10 gap-y-4 border-t border-line py-8 md:grid-cols-12">
              <div className="md:col-span-4">
                <h3 className="font-display text-xl font-medium text-forest">
                  <Outside href={tool.url}>{tool.name}</Outside>
                </h3>
                <p className="mt-2 text-body-sm text-stone">
                  {publisher.name} ({publisher.short})
                </p>
              </div>
              <dl className="space-y-4 md:col-span-8">
                <div>
                  <dt className={label}>What it answers</dt>
                  <dd className="mt-1 text-body text-slate">{tool.answers}</dd>
                </div>
                <div>
                  <dt className={label}>What it rests on</dt>
                  <dd className="mt-1 text-body text-slate">{tool.rests_on}</dd>
                </div>
                <div>
                  <dt className={label}>Method</dt>
                  <dd className="mt-1 text-body text-slate">
                    {tool.method.kind === 'document' ? (
                      <Outside href={tool.method.url}>Method document (PDF)</Outside>
                    ) : (
                      tool.method.note
                    )}
                  </dd>
                </div>
                <div>
                  <dt className={label}>Download</dt>
                  <dd className="mt-1 text-body text-slate">{downloadText(tool)}</dd>
                </div>
                <div>
                  <dt className={label}>Source</dt>
                  <dd className="mt-1 break-words text-body-sm text-stone">
                    <Outside href={tool.source}>{shown(tool.source)}</Outside>. Read on {longDate(tool.read_on)}.
                  </dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="limits" className="mt-16 max-w-3xl border-t border-line pt-8">
        <h2 id="limits" className="font-display text-h3 font-medium text-forest">
          What claims can and cannot show
        </h2>
        <div className="mt-4 space-y-4 text-body text-slate">
          <p>
            A claim is a bill sent to an insurer. {database.claim.text} <Cite href={database.claim.source} />
          </p>
          <p>So claims can show what care was billed, where, for which diagnosis, and what was paid.</p>
          <p>
            Claims cannot show, on their own, whether the patient got better. Nothing on that list records a result.
            Care that was never billed to an insurer leaves no claim at all. This paragraph is our reading of the
            source, not the publisher&apos;s statement.
          </p>
          <p>Who is missing, by the publisher&apos;s own account:</p>
          <ul className="list-disc space-y-2 pl-5">
            {database.missing.map((line) => (
              <li key={line.text}>
                {line.text} <Cite href={line.source} />
              </li>
            ))}
          </ul>
          <p>
            Before you rely on a number from any tool above, open its method document. Which insurers, which years
            and which services a tool covers is written there, not here.
          </p>
        </div>
      </section>

      <section aria-labelledby="upkeep" className="mt-16 max-w-3xl border-t border-line pt-8">
        <h2 id="upkeep" className="font-display text-h3 font-medium text-forest">
          How this page is kept
        </h2>
        <div className="mt-4 space-y-4 text-body text-slate">
          <p>
            Every entry was written from the publisher&apos;s own page. The address we read and the date we read it
            are shown on each entry.
          </p>
          <p>
            The read date says when we looked. It does not say the tool is current. The publisher updates its tools on
            its own schedule.
          </p>
          <p>
            Descriptions are ours. Names are the publisher&apos;s. No figures, charts or text from the tools are
            reproduced here. If a source page goes away, its entry is removed.
          </p>
        </div>
      </section>
    </Section>
  );
}
