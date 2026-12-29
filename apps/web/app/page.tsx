import Link from 'next/link';
import { Section } from '@/components/section';
import { CarbonIcon, FootprintIcon, CapitalIcon } from '@/components/icons';
import { Database, Shield, Layers, Stethoscope } from 'lucide-react';
import { getAllPosts } from '@/lib/blog';
import { FadeIn, StaggerChildren, StaggerItem } from '@/components/motion';

const cliniCarbonStats = [
  { value: '1,413', label: 'Emission Factors' },
  { value: '11', label: 'EPA Sources' },
  { value: '287', label: 'Healthcare-Specific' },
  { value: '2026.1', label: 'Edition' },
];

const differentiators = [
  {
    icon: Layers,
    title: 'Healthcare category mapping',
    description: '60+ NAICS codes mapped to hospital-relevant categories — Pharmaceuticals, Surgical Supplies, Anesthesia, Food Service.',
  },
  {
    icon: Shield,
    title: 'Regulatory framework tags',
    description: 'Every factor marked for GHG Protocol, Colorado HB21-1286, SB 253, Joint Commission, Practice Greenhealth.',
  },
  {
    icon: Database,
    title: 'Audit-ready provenance',
    description: 'Every factor traces to a specific source, version, table, and URL. Copy the citation into your inventory report appendix.',
  },
  {
    icon: Stethoscope,
    title: 'Anesthetic gas quick-reference',
    description: 'The only emission factor reference with clinical context for desflurane, sevoflurane, isoflurane, and N\u2082O.',
  },
];

const products = [
  {
    icon: CarbonIcon,
    tag: 'CliniCarbon',
    title: 'Emission Factor Intelligence',
    status: 'Live',
    statusColor: 'bg-emerald-500',
    description: '1,413 audit-ready healthcare emission factors. Full provenance, healthcare-tagged, regulatory framework mapping.',
    href: '/carbon',
    color: 'text-forest',
    borderColor: 'border-forest/20',
  },
  {
    icon: FootprintIcon,
    tag: 'Footprint',
    title: 'Facility Tracking & Reporting',
    status: 'In development',
    statusColor: 'bg-glacier',
    description: 'Connect meters, invoices, and care data. Automated compliance reporting for CMS, Joint Commission, and state mandates.',
    href: '/#platform',
    color: 'text-glacier',
    borderColor: 'border-glacier/20',
  },
  {
    icon: CapitalIcon,
    tag: 'Capital',
    title: 'Decision Intelligence',
    status: 'Coming',
    statusColor: 'bg-aspen',
    description: 'ROI-ranked capital projects with incentive stacking. Surface the top five moves by emissions reduction and financial return.',
    href: '/#platform',
    color: 'text-aspen',
    borderColor: 'border-aspen/20',
  },
];

const LS_INDIVIDUAL_URL = 'https://lighthousehlth.lemonsqueezy.com/checkout/buy/e18d1771-2464-435d-a082-43009044f595';

export default function Home() {
  return (
    <>
      {/* Hero — Alpine direction. Bone canvas, Fraunces forest h1, mono eyebrow,
          aspen primary CTA, hairline transition into Vital Signs card below.
          No gradient. Copy preserved (already factual / CliniCarbon-forward). */}
      <section className="relative bg-bone">
        <div className="mx-auto max-w-7xl px-6 py-20 md:py-28 lg:px-8">
          <div className="mx-auto max-w-3xl">
            <FadeIn>
              <p
                className="font-mono text-[10px] uppercase tracking-[0.16em]"
                style={{ color: '#6B6F66' }}
              >
                Healthcare Decarbonization · Edition 2026.1
              </p>
            </FadeIn>
            <FadeIn delay={0.1}>
              <h1
                className="mt-4 font-display text-[36px] font-medium leading-[1.08] tracking-[-0.025em] sm:text-[44px] md:text-[48px]"
                style={{ color: '#1F3A2E' }}
              >
                The definitive emission factor reference for healthcare carbon accounting.
              </h1>
            </FadeIn>
            <FadeIn delay={0.2}>
              <p
                className="mt-6 max-w-2xl text-sm leading-relaxed sm:text-base"
                style={{ color: '#2A2E2A' }}
              >
                1,413 audit-ready factors from 11 EPA datasets — curated, healthcare-tagged, and provenance-documented. Built on the same data foundation as the Eckelman et al. study that established US healthcare at 8.5% of national emissions.
              </p>
            </FadeIn>
            <FadeIn delay={0.3}>
              <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
                <a
                  href={LS_INDIVIDUAL_URL}
                  className="lemonsqueezy-button inline-flex h-12 items-center justify-center rounded-sm px-8 font-mono text-[11px] font-medium uppercase tracking-[0.14em] transition-opacity hover:opacity-90"
                  style={{ background: '#D4A84A', color: '#1F3A2E' }}
                >
                  Get CliniCarbon — $750/year
                </a>
                <Link
                  href="/#platform"
                  className="inline-flex h-12 items-center text-sm font-medium underline underline-offset-4 transition-colors hover:opacity-70"
                  style={{ color: '#6B6F66' }}
                >
                  See what we're building →
                </Link>
              </div>
            </FadeIn>
          </div>
        </div>
        <div className="mx-auto h-px max-w-7xl" style={{ background: '#D7CFBD' }} />
      </section>

      {/* Lemon Squeezy overlay checkout */}
      <script src="https://assets.lemonsqueezy.com/lemon.js" defer />

      {/* Vital Signs audit — non-disruptive secondary hero card.
          Hero copy: Version B (Clinical / Credibility-Forward) per
          docs/copy/2026-04-25-vital-signs-launch-copy.md. Single primary CTA;
          secondary link intentionally stripped per Nick. Alpine token-adjacent
          treatment (paper card, forest text, aspen CTA, mono eyebrow) for
          cohesion with /audit. */}
      <section className="bg-[#EFE9DC] px-6 py-12">
        <div className="mx-auto max-w-5xl">
          <FadeIn>
            <div
              className="rounded-sm border p-8 md:p-10"
              style={{ background: '#F7F3E8', borderColor: '#D7CFBD' }}
            >
              <p
                className="font-mono text-[10px] uppercase tracking-[0.18em]"
                style={{ color: '#6B6F66' }}
              >
                Climate Audit · Vital Signs
              </p>
              <h2
                className="mt-3 font-display text-2xl font-medium md:text-3xl"
                style={{ color: '#1F3A2E', lineHeight: 1.15, maxWidth: 720 }}
              >
                The decarbonization levers that actually move tons of CO₂e.
              </h2>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed" style={{ color: '#2A2E2A' }}>
                Vital Signs is a six-step audit for Colorado hospitals — anesthetic gas selection, inhaler formulary,
                building combustion, supply, and governance — scored against the levers with defensible clinical and
                energy evidence behind them. Free. No consultant required.
              </p>
              <div className="mt-6">
                <Link
                  href="/audit"
                  className="inline-flex h-11 items-center gap-2 rounded-sm px-6 font-mono text-[11px] font-medium uppercase tracking-[0.14em] transition-opacity hover:opacity-90"
                  style={{ background: '#D4A84A', color: '#1F3A2E' }}
                >
                  Start the audit →
                </Link>
              </div>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* Stats bar */}
      <section className="border-b border-border-subtle bg-white px-6 py-8">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-x-12 gap-y-4 text-center">
          {cliniCarbonStats.map((stat, i) => (
            <FadeIn key={stat.label} delay={i * 0.1}>
              <div>
                <p className="font-display text-2xl font-bold text-forest">{stat.value}</p>
                <p className="text-xs font-medium text-gray-400">{stat.label}</p>
              </div>
            </FadeIn>
          ))}
        </div>
      </section>

      {/* What's Inside — CliniCarbon differentiators */}
      <Section className="bg-canvas">
        <FadeIn>
          <div className="mb-10">
            <h2 className="font-display text-h4 font-semibold text-neutral-900 md:text-h3">
              What you get that raw EPA data doesn&apos;t give you.
            </h2>
          </div>
        </FadeIn>
        <StaggerChildren className="grid gap-6 md:grid-cols-2">
          {differentiators.map((d, i) => (
            <StaggerItem key={d.title}>
              <div
                className={`rounded-xl border border-border-subtle p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-md ${
                  i === 0 ? 'bg-forest text-white' : 'bg-white'
                }`}
              >
                <d.icon
                  className={i === 0 ? 'mb-3 text-aspen' : 'mb-3 text-primary'}
                  size={24}
                  strokeWidth={1.5}
                />
                <h3 className={`text-sm font-semibold ${i === 0 ? 'text-white' : 'text-neutral-900'}`}>
                  {d.title}
                </h3>
                <p className={`mt-2 text-sm ${i === 0 ? 'text-white/70' : 'text-text-muted'}`}>
                  {d.description}
                </p>
              </div>
            </StaggerItem>
          ))}
        </StaggerChildren>
        <FadeIn delay={0.3}>
          <div className="mt-8 text-center">
            <Link
              href="/carbon"
              className="text-sm font-medium text-primary underline underline-offset-4 hover:text-forest-700"
            >
              See full workbook contents and pricing →
            </Link>
          </div>
        </FadeIn>
      </Section>

      {/* Building the Full Stack — platform roadmap */}
      <Section id="platform" className="bg-white">
        <FadeIn>
          <div className="mb-10">
            <p className="text-xs font-bold uppercase tracking-widest text-primary">Building the full stack</p>
            <h2 className="mt-2 font-display text-h4 font-semibold text-neutral-900 md:text-h3">
              From emission factors to funded capital projects.
            </h2>
            <p className="mt-3 max-w-2xl text-sm text-text-muted">
              CliniCarbon is the data foundation. Facility tracking and capital decision support are next — a complete sustainability intelligence stack for health systems.
            </p>
          </div>
        </FadeIn>
        <StaggerChildren className="grid gap-6 md:grid-cols-3">
          {products.map((product) => (
            <StaggerItem key={product.tag}>
              <Link
                href={product.href}
                className={`block rounded-xl border ${product.borderColor} p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-md`}
              >
                <div className="flex items-center justify-between">
                  <product.icon className={product.color} size={28} />
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold text-white ${product.statusColor}`}>
                    {product.status}
                  </span>
                </div>
                <p className={`mt-4 text-xs font-bold uppercase tracking-widest ${product.color}`}>
                  {product.tag}
                </p>
                <h3 className="mt-1 text-lg font-semibold text-neutral-900">{product.title}</h3>
                <p className="mt-2 text-sm text-text-muted">{product.description}</p>
              </Link>
            </StaggerItem>
          ))}
        </StaggerChildren>
      </Section>

      {/* Credibility — Eckelman citation + founder origin */}
      <FadeIn>
        <section className="bg-forest px-6 py-16 text-center text-white">
          <div className="mx-auto max-w-2xl">
            <blockquote className="font-display text-lg font-semibold leading-relaxed sm:text-xl">
              US healthcare is responsible for 8.5% of national greenhouse gas emissions — more than the entire agriculture sector.
            </blockquote>
            <p className="mt-4 text-xs text-white/50">
              Eckelman et al., <em>Health Affairs</em>, 2020
            </p>
            <div className="mx-auto mt-8 h-px w-12 bg-white/20" />
            <p className="mt-8 text-sm leading-relaxed text-white/60">
              &ldquo;Lighthouse HLTH exists to give the people reducing that number better tools.&rdquo;
            </p>
            <p className="mt-2 text-xs text-white/40">
              — Nicolas Vinson, Founder
            </p>
          </div>
        </section>
      </FadeIn>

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

      {/* Final CTA — Alpine: forest flat surface (no gradient), aspen CTA */}
      <FadeIn>
        <section className="bg-forest px-6 py-20 text-center text-white">
          <div className="mx-auto max-w-2xl">
            <h2 className="font-display text-h4 font-semibold md:text-h3">
              Stop assembling emission factors from scratch.
            </h2>
            <p className="mt-4 text-sm text-white/70">
              CliniCarbon gives your team the definitive healthcare carbon accounting reference — auditable, complete, and always current.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <a
                href={LS_INDIVIDUAL_URL}
                className="lemonsqueezy-button inline-flex h-12 items-center justify-center rounded-sm px-8 font-mono text-[11px] font-medium uppercase tracking-[0.14em] transition-opacity hover:opacity-90"
                style={{ background: '#D4A84A', color: '#1F3A2E' }}
              >
                Get the 2026 Reference →
              </a>
              <Link
                href="/contact"
                className="inline-flex h-12 items-center text-sm font-medium text-white/70 transition-colors hover:text-white"
              >
                Questions? nick@lighthousehlth.com
              </Link>
            </div>
          </div>
        </section>
      </FadeIn>
    </>
  );
}
