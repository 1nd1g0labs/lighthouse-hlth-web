import Link from 'next/link';
import type { Metadata } from 'next';
import { AsOf } from '@/components/as-of';
import { Cite } from '@/components/insurance/cite';
import { PlanYearSimulator } from '@/components/insurance/plan-year-simulator';
import { Section } from '@/components/section';
import { READ_ON, SOURCES } from '@/lib/insurance/sources';

const SITE_URL = 'https://www.lighthousehlth.com';
const TITLE = 'Health insurance in Colorado: find it, vet it, use it';
const DESCRIPTION =
  "How to find, vet and use health insurance in Colorado, from named public sources, with a simulator that shows what a plan's terms cost by month.";
const AS_OF = 'January 1, 2027';
const url = `${SITE_URL}/colorado-health-insurance`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: url },
  openGraph: { title: TITLE, description: DESCRIPTION, url, siteName: 'Lighthouse HLTH', type: 'website' },
};

const link = 'text-forest underline decoration-aspen decoration-2 underline-offset-4 hover:decoration-forest';
const stepTitle = 'font-display text-h3 font-medium text-forest';
const itemTitle = 'font-display text-xl font-medium text-forest';

function Item({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-line py-6">
      <h3 className={itemTitle}>{title}</h3>
      <div className="mt-2 space-y-2 text-body text-slate">{children}</div>
    </div>
  );
}

export default function ColoradoHealthInsurancePage() {
  return (
    <Section className="bg-canvas">
      <header className="max-w-3xl">
        <h1 className="font-display text-h2 font-medium text-forest">{TITLE}</h1>
        <p className="mt-4 text-body-lg text-stone">
          For Colorado residents, and for the care teams who get asked at the front desk.
        </p>
        <AsOf asOf={AS_OF} next="after open enrollment closes on January 15, 2027" className="mt-4" />
        <p className="mt-1 text-body-sm text-stone">
          If you are reading this after that date and the page has not changed, treat it as out of date and check the
          sources.
        </p>
      </header>

      <p className="mt-8 max-w-3xl border-l-4 border-aspen bg-paper p-5 text-body text-slate">
        January 15, 2027 is the last day of open enrollment on Colorado&apos;s marketplace for 2027 coverage. Plans
        bought from December 16 to January 15 start February 1. <Cite k="C1" /> Health First Colorado takes
        applications all year. <Cite k="C6" />
      </p>

      <div className="mt-10">
        <PlanYearSimulator />
      </div>

      <section aria-labelledby="find" className="mt-16 max-w-3xl">
        <h2 id="find" className={stepTitle}>
          1. Find it
        </h2>
        <p className="mb-6 mt-2 text-body text-stone">Three doors into coverage. Start with the one that fits.</p>
        <Item title="Through a job">
          <p>Ask your employer which plans it offers and how much of the premium it pays.</p>
        </Item>
        <Item title="Connect for Health Colorado">
          <p>
            The state marketplace: connectforhealthco.com. Compare individual and family plans and apply for help with
            the premium in one place.
          </p>
          <p>
            Open enrollment: November 1 to January 15. <Cite k="C1" />
          </p>
          <p>
            Other times: a life event opens a window that generally lasts 60 days. Examples: losing other coverage,
            moving, marriage or divorce, a birth or adoption, turning 26. <Cite k="C1" />
          </p>
          <p>
            Help with the premium: tax credits cover household incomes from 100% to 400% of the federal poverty level.{' '}
            <Cite k="H-PTC" /> The larger credits of recent years have expired, so check your price again.{' '}
            <Cite k="K1" />
          </p>
        </Item>
        <Item title="Health First Colorado and CHP+">
          <p>
            Colorado&apos;s Medicaid program and Child Health Plan Plus. Apply any time <Cite k="C6" /> at co.gov/PEAK
            or 1-800-221-3943. <Cite k="M0" /> Buy-in programs exist for working adults with disabilities{' '}
            <Cite k="S-BA" /> and for children with disabilities. <Cite k="S-BC" />
          </p>
        </Item>
        <Item title="OmniSalud">
          <p>
            Marketplace plans open to Coloradans regardless of documentation status. Places with financial help are
            limited for 2027; full-price plans can be bought through January 15. <Cite k="C10" />
          </p>
        </Item>
        <Item title="Free help choosing and applying">
          <p>
            1-855-752-6749, weekdays 8 to 5. <Cite k="C3" /> Brokers can recommend a plan. Assisters help you apply but
            cannot recommend one. Neither charges you. <Cite k="C4" />
          </p>
        </Item>
        <p className="border-t border-line pt-4 text-body-sm text-slate">
          The state agencies named here are on the{' '}
          <Link href="/front-range-health-map" className={link}>
            Front Range Health Map
          </Link>
          .
        </p>
      </section>

      <section aria-labelledby="vet" className="mt-16 max-w-3xl">
        <h2 id="vet" className={stepTitle}>
          2. Vet it
        </h2>
        <p className="mb-6 mt-2 text-body text-stone">The lowest premium is not always the lowest cost.</p>
        <Item title="Read the Summary of Benefits and Coverage">
          <p>
            Every plan must give you one. <Cite k="H-SBC2" /> It uses the same layout for every plan, so you can
            compare two side by side. <Cite k="H-SBC1" />
          </p>
        </Item>
        <Item title="Check the network yourself">
          <p>
            Look up your doctors, hospital and pharmacy in the insurer&apos;s own directory. Then call the office and
            ask if it takes that exact plan.
          </p>
          <p className="text-body-sm">
            For Health First Colorado, see the{' '}
            <Link href="/colorado-medicaid-directory" className={link}>
              Colorado Medicaid Directory Check
            </Link>
            .
          </p>
        </Item>
        <Item title="Add up the whole year">
          <p>
            Twelve premiums, plus what you expect to pay for care. If you have a condition that needs regular care,
            assume you will reach the deductible and look hard at the out-of-pocket maximum.
          </p>
          <p>
            For 2027 marketplace plans the maximum can be no more than $12,000 for one person or $24,000 for a family.{' '}
            <Cite k="G1" /> <Cite k="H-OOP" />
          </p>
        </Item>
        <Item title="Know the plan type">
          <ul className="space-y-1">
            <li>HMO: care inside the network only, as a rule.</li>
            <li>EPO: network only, except in an emergency.</li>
            <li>POS: network costs less. Specialists need a referral.</li>
            <li>PPO: out of network is allowed and costs more.</li>
          </ul>
          <p>
            <Cite k="H-GL" />
          </p>
        </Item>
        <Item title="Two Colorado labels">
          <p>
            Colorado Option: plans with $0 primary care and mental health visits and the same fixed costs at every
            company. <Cite k="C8" />
          </p>
          <p>
            Catastrophic: only for people under 30 or with a hardship or affordability exemption. <Cite k="H-CAT" />
          </p>
        </Item>
      </section>

      <section aria-labelledby="use" className="mt-16 max-w-3xl">
        <h2 id="use" className={stepTitle}>
          3. Use it
        </h2>
        <p className="mb-6 mt-2 text-body text-stone">Know what each bill is before you pay it.</p>
        <Item title="What you pay, in order">
          <ol className="list-decimal space-y-1 pl-5">
            <li>You pay the full cost of covered care, until the deductible is met.</li>
            <li>You pay a share (coinsurance or a copay), until the out-of-pocket maximum is met.</li>
            <li>The plan pays covered care in full.</li>
          </ol>
          <p>The premium is separate. You pay it every month, all year, whether or not you use care.</p>
          <ul className="space-y-1">
            <li>Deductible: what you pay before the plan starts to pay.</li>
            <li>Copay: a fixed amount for a service.</li>
            <li>Coinsurance: your percentage of the cost.</li>
            <li>Out-of-pocket maximum: the most you pay for covered care in a plan year.</li>
          </ul>
          <p>
            <Cite k="H-GL" />
          </p>
        </Item>
        <Item title="Before a visit or procedure">
          <p>
            Ask two things: is everyone involved in my network, and does this need prior authorization from my plan?{' '}
            <Cite k="H-GL" />
          </p>
          <p className="text-body-sm">
            For what a common procedure costs at different Colorado facilities, see the{' '}
            <Link href="/colorado-claims-data" className={link}>
              Colorado Claims Data Guide
            </Link>
            .
          </p>
        </Item>
        <Item title="A surprise bill">
          <p>
            Federal <Cite k="G2" /> and Colorado law <Cite k="S-NSA" /> protect you from out-of-network bills for
            emergency care and for care at an in-network hospital or surgery center. Colorado&apos;s law also covers
            private ground ambulance. <Cite k="S-NSA" />
          </p>
        </Item>
        <Item title="A hospital bill you cannot pay">
          <p>
            Ask the billing office about Hospital Discounted Care. It covers households at or below 250% of the federal
            poverty guidelines, with or without insurance, whatever your immigration status. <Cite k="S-HDC" />
          </p>
        </Item>
        <Item title="A problem with your insurer">
          <p>
            Colorado Division of Insurance, Consumer Services: 303-894-7490 or 800-930-3745. It answers questions and
            investigates complaints. <Cite k="S-DOI" />
          </p>
        </Item>
      </section>

      <section aria-labelledby="care-teams" className="mt-16 max-w-3xl border-t border-line pt-8">
        <h2 id="care-teams" className={stepTitle}>
          For care teams: four answers worth keeping by the front desk
        </h2>
        <dl className="mt-6 space-y-5 text-body text-slate">
          <div>
            <dt className="font-medium text-forest">&ldquo;I have no insurance.&rdquo;</dt>
            <dd>
              Health First Colorado takes applications all year at co.gov/PEAK. <Cite k="C6" /> <Cite k="M0" />
            </dd>
          </div>
          <div>
            <dt className="font-medium text-forest">&ldquo;I just lost my coverage.&rdquo;</dt>
            <dd>
              That opens a marketplace window that generally lasts 60 days. Free help: 1-855-752-6749.{' '}
              <Cite k="C1" /> <Cite k="C3" />
            </dd>
          </div>
          <div>
            <dt className="font-medium text-forest">&ldquo;I can&apos;t pay this hospital bill.&rdquo;</dt>
            <dd>
              Hospital Discounted Care, through the hospital&apos;s billing office. <Cite k="S-HDC" />
            </dd>
          </div>
          <div>
            <dt className="font-medium text-forest">&ldquo;My plan won&apos;t pay.&rdquo;</dt>
            <dd>
              Division of Insurance, Consumer Services: 303-894-7490. <Cite k="S-DOI" />
            </dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="sources" className="mt-16 max-w-3xl border-t border-line pt-8">
        <h2 id="sources" className={stepTitle}>
          Sources
        </h2>
        <p className="mt-2 text-body text-slate">Named public sources, each read on {READ_ON}.</p>
        <ul className="mt-4 space-y-2 text-body-sm text-stone">
          {Object.values(SOURCES).map((address) => (
            <li key={address} className="break-words">
              <a href={address} target="_blank" rel="noopener noreferrer" className={link}>
                {address.replace(/^https:\/\//, '')}
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-body text-slate">General information, not insurance, legal or medical advice.</p>
        <p className="mt-2 text-body text-slate">
          <a href="/colorado-health-insurance-print.pdf" className={link}>
            Print version (PDF, two pages)
          </a>
          . As of {AS_OF}.
        </p>
      </section>
    </Section>
  );
}
