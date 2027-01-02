import Link from 'next/link';
import type { Metadata } from 'next';
import { Section } from '@/components/section';
import { getAllPosts } from '@/lib/blog';
import { FIRST_READOUT, getAllIssues } from '@/lib/readouts';
import { cardSpan, resources } from '@/lib/resources';
import { FadeIn, StaggerChildren, StaggerItem } from '@/components/motion';

export const metadata: Metadata = {
  title: { absolute: 'Lighthouse HLTH | Technology and policy reference for US healthcare' },
  description: 'A technical reference for healthcare organizations in the United States. Tools and data you can check, built to make care easier to get, easier to give and less costly.',
  alternates: { canonical: 'https://www.lighthousehlth.com' },
};

// The hero's three questions, under the names the sector gives them.
const AXES = [
  { term: 'Access', plain: 'Care that is easier to get.' },
  { term: 'Administrative burden', plain: 'Care that is easier to give.' },
  { term: 'Total cost of care', plain: 'Care that costs less to get and to give.' },
];

/** Grid classes for each width a resource card can take. See cardSpan. */
const SPAN = {
  half: 'lg:col-span-3',
  third: 'lg:col-span-2',
  thirdLast: 'md:col-span-2 lg:col-span-2',
} as const;

export default function Home() {
  // Until the first readout is out, its card says when the first one is due.
  const notes: Record<string, string> =
    getAllIssues().length === 0 ? { 'colorado-medicaid-directory': FIRST_READOUT } : {};

  return (
    <>
      {/* Hero: what Lighthouse HLTH is for. Bone canvas, forest h1, mono eyebrow. */}
      <section className="relative bg-bone">
        <div className="mx-auto max-w-7xl px-6 py-20 md:py-28 lg:px-8">
          <div className="mx-auto max-w-3xl">
            <FadeIn>
              <p
                className="font-mono text-[10px] uppercase tracking-[0.16em]"
                style={{ color: '#6B6F66' }}
              >
                Technology and policy reference · US healthcare
              </p>
            </FadeIn>
            <FadeIn delay={0.1}>
              <h1
                className="mt-4 font-display text-[36px] font-medium leading-[1.08] tracking-[-0.025em] sm:text-[44px] md:text-[48px]"
                style={{ color: '#1F3A2E' }}
              >
                Care should be easier to get and easier to give.
              </h1>
            </FadeIn>
            <FadeIn delay={0.2}>
              <p
                className="mt-6 max-w-2xl text-sm leading-relaxed sm:text-base"
                style={{ color: '#2A2E2A' }}
              >
                Lighthouse HLTH is a technical reference for healthcare organizations in the United States. We publish tools and data you can check, and we hold each one to three questions: does it improve care for patients, does it make care easier for providers to give, and does it bring the cost down?
              </p>
            </FadeIn>
            <FadeIn delay={0.3}>
              <p
                className="mt-4 max-w-2xl text-sm leading-relaxed sm:text-base"
                style={{ color: '#2A2E2A' }}
              >
                Bringing the cost down is the part that benefits everyone. When care costs less to get and to give, private insurance can be a supplement, not the lifeline.
              </p>
            </FadeIn>
            <FadeIn delay={0.4}>
              <dl className="mt-10 grid max-w-2xl gap-x-8 gap-y-5 sm:grid-cols-3">
                {AXES.map((axis) => (
                  <div key={axis.term} className="border-t pt-3" style={{ borderColor: '#D7CFBD' }}>
                    <dt
                      className="font-display text-lg font-medium leading-tight"
                      style={{ color: '#1F3A2E' }}
                    >
                      {axis.term}
                    </dt>
                    <dd className="mt-1.5 text-sm leading-snug" style={{ color: '#2A2E2A' }}>
                      {axis.plain}
                    </dd>
                  </div>
                ))}
              </dl>
            </FadeIn>
          </div>
        </div>
        <div className="mx-auto h-px max-w-7xl" style={{ background: '#D7CFBD' }} />
      </section>

      {/* Resources: equal cards, in the order of lib/resources.ts. */}
      <section id="resources" className="bg-[#EFE9DC] px-6 py-12 md:py-16">
        <div className="mx-auto max-w-5xl">
          <FadeIn>
            <h2
              className="font-display text-2xl font-medium md:text-3xl"
              style={{ color: '#1F3A2E', lineHeight: 1.15 }}
            >
              Resources
            </h2>
          </FadeIn>
          <StaggerChildren className="mt-8 grid auto-rows-fr gap-6 md:grid-cols-2 lg:grid-cols-6">
            {resources.map((resource, index) => (
              <StaggerItem key={resource.slug} className={`h-full ${SPAN[cardSpan(index, resources.length)]}`}>
                <Link
                  href={resource.href}
                  className="group flex h-full flex-col rounded-sm border p-8 transition-shadow duration-300 hover:shadow-md"
                  style={{ background: '#F7F3E8', borderColor: '#D7CFBD' }}
                >
                  <p
                    className="font-mono text-[10px] uppercase tracking-[0.18em]"
                    style={{ color: '#6B6F66' }}
                  >
                    {resource.kind}
                  </p>
                  <h3
                    className="mt-3 font-display text-xl font-medium md:text-2xl"
                    style={{ color: '#1F3A2E', lineHeight: 1.15 }}
                  >
                    {resource.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed" style={{ color: '#2A2E2A' }}>
                    {resource.blurb}
                  </p>
                  {notes[resource.slug] && (
                    <p className="mt-2 text-sm leading-relaxed" style={{ color: '#2A2E2A' }}>
                      {notes[resource.slug]}
                    </p>
                  )}
                  <span
                    className="mt-auto pt-6 text-sm font-medium underline underline-offset-4 group-hover:opacity-70"
                    style={{ color: '#1F3A2E' }}
                  >
                    {resource.linkLabel} →
                  </span>
                </Link>
              </StaggerItem>
            ))}
          </StaggerChildren>
        </div>
      </section>

      {/* Origin story */}
      <Section className="bg-white">
        <FadeIn>
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-primary">Trusted roots</p>
            <p className="mt-4 text-sm leading-relaxed text-neutral-700">
              Founded by Nicolas Vinson, who bootstrapped shadow.eco to 100+ hospitals across Europe and Canada. Lighthouse HLTH brings that operational depth to US healthcare, starting with the data layer.
            </p>
          </div>
        </FadeIn>
      </Section>

      {/* Blog Preview */}
      <Section className="bg-canvas">
        <FadeIn>
          <h2 className="mb-8 font-display text-h5 font-semibold text-neutral-900">
            Latest from the editorial
          </h2>
        </FadeIn>
        <StaggerChildren className="grid gap-4 md:grid-cols-3">
          {getAllPosts().slice(0, 3).map((post) => (
            <StaggerItem key={post.slug}>
              <Link
                href={`/blog/${post.slug}`}
                className="group block overflow-hidden rounded-lg border border-border-subtle bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-md"
              >
                <div className="p-5">
                  <p className="text-[10px] font-medium text-text-muted">{post.date}</p>
                  <h3 className="mt-1 text-sm font-semibold text-neutral-900 group-hover:text-primary">
                    {post.title}
                  </h3>
                  <p className="mt-2 text-xs text-text-muted">{post.excerpt}</p>
                </div>
              </Link>
            </StaggerItem>
          ))}
        </StaggerChildren>
      </Section>
    </>
  );
}
