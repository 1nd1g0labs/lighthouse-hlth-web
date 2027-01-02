'use client';

import { useId, useState } from 'react';
import clsx from 'clsx';
import { Cite } from '@/components/insurance/cite';
import { HEALTH_FIRST, MONTHS, MONTH_NAMES, scenarioItems, simulate } from '@/lib/insurance/simulate';
import type { PlanTerms, ScenarioId } from '@/lib/insurance/simulate';

type PlanChoice = 'health-first' | 'yours';
type Typed = { premium: string; deductible: string; coinsurancePct: string; visitCopay: string; oopMax: string };

const PLANS: { id: PlanChoice; name: string }[] = [
  { id: 'health-first', name: 'Health First Colorado' },
  { id: 'yours', name: 'Your plan' },
];
const SCENARIOS: { id: ScenarioId; name: string }[] = [
  { id: 'few', name: 'A few visits' },
  { id: 'monthly', name: 'A visit every month' },
  { id: 'event', name: 'A few visits and one large bill' },
];
const FIELDS: { key: keyof Typed; name: string }[] = [
  { key: 'premium', name: 'Monthly premium' },
  { key: 'deductible', name: 'Deductible' },
  { key: 'coinsurancePct', name: 'Coinsurance (your share after the deductible)' },
  { key: 'visitCopay', name: 'Copay for a visit' },
  { key: 'oopMax', name: 'Out-of-pocket maximum' },
];

const BAR_HEIGHT = 168;
// Fills: the site's aspen for the premium and a lighter step of its forest green for care,
// a pair that stays apart for color-blind readers. What the plan pays is drawn hollow.
const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const money = (n: number) => dollars.format(n);
/** A typed amount, or null when the field is empty or not a number. */
const typed = (s: string) => (s.trim() === '' || !Number.isFinite(Number(s)) ? null : Math.max(0, Number(s)));

const label = 'font-mono text-[11px] uppercase tracking-[0.16em] text-stone';
const field =
  'mt-1 w-full rounded-sm border border-line bg-canvas px-3 py-2 text-body text-slate focus-visible:outline focus-visible:outline-2 focus-visible:outline-forest';
const jump =
  'font-medium text-forest underline decoration-aspen decoration-2 underline-offset-4 hover:decoration-forest focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest';
const choice = (on: boolean) =>
  clsx(
    'rounded-sm border px-3 py-2 text-left text-body-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest',
    on ? 'border-forest bg-forest text-paper' : 'border-line bg-canvas text-slate hover:border-forest',
  );

export function PlanYearSimulator() {
  const id = useId();
  const [plan, setPlan] = useState<PlanChoice>('health-first');
  const [scenario, setScenario] = useState<ScenarioId>('event');
  const [startMonth, setStartMonth] = useState(0);
  const [visitCost, setVisitCost] = useState('150');
  const [billAmount, setBillAmount] = useState('20000');
  const [billMonth, setBillMonth] = useState(5);
  const [terms, setTerms] = useState<Typed>({ premium: '', deductible: '', coinsurancePct: '', visitCopay: '', oopMax: '' });
  const [active, setActive] = useState<number | null>(null);

  const yours: PlanTerms = {
    premium: typed(terms.premium) ?? 0,
    deductible: typed(terms.deductible) ?? 0,
    coinsurancePct: Math.min(100, typed(terms.coinsurancePct) ?? 0),
    visitCopay: typed(terms.visitCopay) ?? 0,
    oopMax: typed(terms.oopMax),
  };
  const nothingTyped = Object.values(terms).every((value) => typed(value) === null);
  const waiting = plan === 'yours' && nothingTyped;
  const current = plan === 'health-first' ? HEALTH_FIRST : yours;
  const year = simulate(current, scenarioItems(scenario, typed(visitCost) ?? 0, typed(billAmount) ?? 0, billMonth), startMonth);
  const totals = year.months.map((m) => m.premium + m.patientCare + m.planPays);
  const tallest = Math.max(1, ...totals);
  const shownMonth = active ?? totals.indexOf(Math.max(...totals));
  const shown = year.months[shownMonth];
  const px = (amount: number) => (amount > 0 ? Math.max(3, Math.round((amount / tallest) * BAR_HEIGHT)) : 0);

  return (
    <section aria-labelledby={`${id}-title`} className="rounded-sm border border-line bg-paper p-4 sm:p-6 md:p-8">
      <h2 id={`${id}-title`} className="font-display text-h3 font-medium text-forest">
        A plan year in dollars
      </h2>
      <p className="mt-2 max-w-3xl text-body text-slate">
        Pick a plan and a year of care. The chart shows what is paid each month. Change any number.
      </p>
      <div role="note" className="mt-4 max-w-3xl rounded-sm border-l-4 border-aspen bg-canvas px-4 py-3 text-body text-slate">
        <p>
          General information, not insurance, legal or medical advice. The simulator does arithmetic on the numbers
          shown. It does not recommend a plan.
        </p>
        <p className="mt-2">
          It is a simulation, not a quote, a bill or a prediction of what you will pay. Your costs will differ.{' '}
          <a href="#why-your-costs-will-differ" className={jump}>
            Why your costs will differ
          </a>
        </p>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-3">
        <fieldset>
          <legend className={label}>Plan</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {PLANS.map((p) => (
              <button key={p.id} type="button" aria-pressed={plan === p.id} onClick={() => setPlan(p.id)} className={choice(plan === p.id)}>
                {p.name}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="md:col-span-2">
          <legend className={label}>Care this year</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {SCENARIOS.map((s) => (
              <button key={s.id} type="button" aria-pressed={scenario === s.id} onClick={() => setScenario(s.id)} className={choice(scenario === s.id)}>
                {s.name}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      {waiting ? (
        <p className="mt-8 rounded-sm border border-dashed border-stone p-6 text-body text-slate">
          Enter the numbers from your plan&apos;s Summary of Benefits and Coverage.
        </p>
      ) : (
        <>
          <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-5">
            <div className="col-span-2 md:col-span-1">
              <dt className={label}>You pay this year</dt>
              <dd className="mt-1 font-display text-h3 font-medium text-forest">{money(year.totals.patient)}</dd>
            </div>
            <div>
              <dt className={label}>Premiums</dt>
              <dd className="mt-1 text-xl text-slate">{money(year.totals.premiums)}</dd>
            </div>
            <div>
              <dt className={label}>Care</dt>
              <dd className="mt-1 text-xl text-slate">{money(year.totals.care)}</dd>
            </div>
            <div>
              <dt className={label}>Highest month</dt>
              <dd className="mt-1 text-xl text-slate">
                {money(year.totals.highestMonth.amount)}
                {year.totals.highestMonth.amount > 0 && (
                  <span className="ml-2 text-body-sm text-stone">{MONTH_NAMES[year.totals.highestMonth.index]}</span>
                )}
              </dd>
            </div>
            <div>
              <dt className={label}>The plan pays</dt>
              <dd className="mt-1 text-xl text-slate">{money(year.totals.planPays)}</dd>
            </div>
          </dl>

          <div className="mt-8">
            <div className="relative">
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 border-t border-line">
                <span className="absolute right-0 top-1 text-[11px] text-stone">{money(tallest)}</span>
              </div>
              <div
                role="group"
                aria-label="What is paid each month. The same numbers are in the table below."
                className="grid grid-cols-12 items-end gap-1 border-b border-line md:gap-3"
                style={{ height: BAR_HEIGHT + 8 }}
                onMouseLeave={() => setActive(null)}
              >
                {year.months.map((m, index) => (
                  <button
                    key={MONTHS[index]}
                    type="button"
                    aria-label={`${MONTH_NAMES[index]}: premium ${money(m.premium)}, care you pay ${money(m.patientCare)}, care the plan pays ${money(m.planPays)}`}
                    onMouseEnter={() => setActive(index)}
                    onFocus={() => setActive(index)}
                    onBlur={() => setActive(null)}
                    className={clsx(
                      'flex h-full flex-col-reverse items-stretch gap-[2px] rounded-t-sm px-[2px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-forest',
                      shownMonth === index && 'bg-canvas',
                    )}
                  >
                    {m.premium > 0 && <span className="rounded-sm bg-aspen" style={{ height: px(m.premium) }} />}
                    {m.patientCare > 0 && <span className="rounded-sm bg-[#2A8054]" style={{ height: px(m.patientCare) }} />}
                    {m.planPays > 0 && (
                      <span className="rounded-sm border border-stone/70 bg-line/40" style={{ height: px(m.planPays) }} />
                    )}
                  </button>
                ))}
              </div>
            </div>
            <div aria-hidden="true" className="mt-2 grid grid-cols-12 gap-1 text-center text-[11px] text-stone md:gap-3">
              {MONTHS.map((name, index) => (
                <div key={name} className={clsx(index < startMonth && 'opacity-50')}>
                  {name}
                  <div className="h-4 text-forest">
                    {year.deductibleMetMonth === index && '▲'}
                    {year.oopMetMonth === index && '◆'}
                  </div>
                </div>
              ))}
            </div>

            <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-body-sm text-slate">
              <li className="flex items-center gap-2">
                <span aria-hidden="true" className="h-3 w-3 rounded-sm bg-aspen" />
                Premium
              </li>
              <li className="flex items-center gap-2">
                <span aria-hidden="true" className="h-3 w-3 rounded-sm bg-[#2A8054]" />
                Care you pay
              </li>
              <li className="flex items-center gap-2">
                <span aria-hidden="true" className="h-3 w-3 rounded-sm border border-stone/70 bg-line/40" />
                Care the plan pays
              </li>
              {year.deductibleMetMonth !== null && <li>▲ Deductible met</li>}
              {year.oopMetMonth !== null && <li>◆ Out-of-pocket maximum met</li>}
            </ul>

            <p aria-live="polite" className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-body-sm text-slate">
              <span className="font-medium text-forest">{MONTH_NAMES[shownMonth]}</span>
              <span>Premium {money(shown.premium)}</span>
              <span>Care you pay {money(shown.patientCare)}</span>
              <span>Care the plan pays {money(shown.planPays)}</span>
            </p>
          </div>

          <ul className="mt-4 space-y-1 text-body-sm text-slate">
            {current.deductible > 0 && (
              <li>
                {year.deductibleMetMonth === null
                  ? 'Deductible not met this year'
                  : `Deductible met in ${MONTH_NAMES[year.deductibleMetMonth]}`}
              </li>
            )}
            {current.oopMax !== null && (
              <li>
                {year.oopMetMonth === null
                  ? 'Out-of-pocket maximum not met this year'
                  : `Out-of-pocket maximum met in ${MONTH_NAMES[year.oopMetMonth]}`}
              </li>
            )}
            {year.totals.uncovered > 0 && <li>Paid in full by you before coverage starts: {money(year.totals.uncovered)}</li>}
          </ul>
        </>
      )}

      <div className="mt-8 grid gap-8 border-t border-line pt-6 md:grid-cols-2">
        <div>
          <h3 className={label}>Plan terms</h3>
          {plan === 'health-first' ? (
            <ul className="mt-2 space-y-2 text-body text-slate">
              <li>
                Monthly premium: none. <Cite k="C6" />
              </li>
              <li>
                Deductible: none. <Cite k="C6" />
              </li>
              <li>
                Co-pays: none for most services. $8 for each non-emergency emergency room visit. <Cite k="M2" />
              </li>
              <li className="text-body-sm text-stone">
                Buy-in programs charge a monthly premium. <Cite k="S-BA" /> Child Health Plan Plus members have
                co-pays. <Cite k="M2" />
              </li>
            </ul>
          ) : (
            <div className="mt-2 grid gap-4 sm:grid-cols-2">
              {FIELDS.map((f) => (
                <label key={f.key} className={clsx('block text-body-sm text-slate', f.key === 'coinsurancePct' && 'sm:col-span-2')}>
                  {f.name}
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={f.key === 'coinsurancePct' ? 100 : undefined}
                    value={terms[f.key]}
                    onChange={(event) => setTerms({ ...terms, [f.key]: event.target.value })}
                    className={field}
                  />
                </label>
              ))}
              <p className="text-body-sm text-stone sm:col-span-2">
                For 2027 marketplace plans the maximum can be no more than $12,000 for one person. <Cite k="G1" />
              </p>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <label className="block text-body-sm text-slate">
            <span className={label}>Coverage starts</span>
            <select value={startMonth} onChange={(event) => setStartMonth(Number(event.target.value))} className={field}>
              {MONTH_NAMES.map((name, index) => (
                <option key={name} value={index}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <p className="text-body-sm text-stone">
            Plans bought from December 16 to January 15 start February 1. <Cite k="C1" /> The benefit year ends
            December 31 even if coverage started after January 1. <Cite k="H-BY" />
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-body-sm text-slate sm:col-span-2">
              Cost of one visit (example, change it)
              <input type="number" inputMode="decimal" min={0} value={visitCost} onChange={(event) => setVisitCost(event.target.value)} className={field} />
            </label>
            {scenario === 'event' && (
              <>
                <label className="block text-body-sm text-slate">
                  Large bill (example, change it)
                  <input type="number" inputMode="decimal" min={0} value={billAmount} onChange={(event) => setBillAmount(event.target.value)} className={field} />
                </label>
                <label className="block text-body-sm text-slate">
                  Month of the large bill
                  <select value={billMonth} onChange={(event) => setBillMonth(Number(event.target.value))} className={field}>
                    {MONTH_NAMES.map((name, index) => (
                      <option key={name} value={index}>
                        {name}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}
          </div>
          <p className="text-body-sm text-stone">These amounts are examples to show the arithmetic. They are not prices.</p>
        </div>
      </div>

      {!waiting && (
        <div className="mt-8 overflow-x-auto border-t border-line pt-6">
          <table aria-label="A plan year in dollars, by month" className="w-full text-right text-body-sm text-slate">
            <thead>
              <tr className="border-b border-line align-bottom text-stone">
                <th scope="col" className="py-2 text-left font-normal">Month</th>
                <th scope="col" className="py-2 pl-2 font-normal">Premium</th>
                <th scope="col" className="py-2 pl-2 font-normal">Care you pay</th>
                <th scope="col" className="py-2 pl-2 font-normal">The plan pays</th>
                <th scope="col" className="py-2 pl-2 font-normal">You have paid so far</th>
              </tr>
            </thead>
            <tbody>
              {year.months.map((m, index) => (
                <tr key={MONTHS[index]} className="border-b border-line/60">
                  <th scope="row" className="py-1.5 text-left font-normal">
                    <span className="sm:hidden">{MONTHS[index]}</span>
                    <span className="hidden sm:inline">{MONTH_NAMES[index]}</span>
                  </th>
                  <td className="py-1.5">{money(m.premium)}</td>
                  <td className="py-1.5">{money(m.patientCare)}</td>
                  <td className="py-1.5">{money(m.planPays)}</td>
                  <td className="py-1.5">{money(m.cumulative)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div id="why-your-costs-will-differ" className="mt-8 scroll-mt-24 border-t border-line pt-6">
        <h3 className="font-display text-xl font-medium text-forest">Why your costs will differ</h3>
        <p className="mt-2 max-w-3xl text-body text-slate">
          Every plan and every year of care is different. Common reasons your numbers will not match this simulation
          (not a complete list):
        </p>
        <ul className="mt-4 list-disc pl-5 text-body-sm text-slate marker:text-aspen-700 md:columns-2 md:gap-x-12 [&>li]:mb-3 [&>li]:break-inside-avoid">
          <li>The amounts are examples. What a provider charges, and what a plan allows for the same care, vary.</li>
          <li>
            Plans treat kinds of care differently. Many plans pay for certain services, like a checkup, before the
            deductible is met. <Cite k="H-DED" /> The simulator treats every visit alike and all other care alike.
          </li>
          <li>
            Some plans have separate deductibles for certain services. <Cite k="H-DED" />
          </li>
          <li>
            Family plans often have both an individual deductible and a family deductible. <Cite k="H-DED" /> The
            simulator follows one person.
          </li>
          <li>
            The out-of-pocket maximum does not include care outside the network, services the plan does not cover, or
            charges above the plan&apos;s allowed amount. <Cite k="H-OOP" /> The simulator treats all care as covered
            and inside the network.
          </li>
          <li>
            The premium is one flat amount here. Premium tax credits and an employer&apos;s share are left out.
          </li>
          <li>Prescriptions are left out.</li>
          <li>
            Public programs: buy-in programs charge a monthly premium. <Cite k="S-BA" /> Child Health Plan Plus
            members have co-pays. <Cite k="M2" /> The Health First Colorado terms here show neither, and leave out the
            $8 emergency room co-pay.
          </li>
          <li>Each cost is shown in the month of the care. Bills often arrive later.</li>
          <li>A change of plan during the year is left out. A new plan has its own terms.</li>
        </ul>
        <p className="mt-4 max-w-3xl text-body-sm text-slate">
          For your own numbers, use your plan&apos;s Summary of Benefits and Coverage, or ask the plan. Brokers and
          assisters help at no charge. <Cite k="C4" /> Your plan documents govern.
        </p>
      </div>

      <div className="mt-8 max-w-3xl border-t border-line pt-6 text-body-sm text-slate">
        <h3 className={label}>How the arithmetic works</h3>
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          <li>The premium is charged every month from the month coverage starts.</li>
          <li>
            A visit with a copay costs the copay. In this simulator it does not count toward the deductible and does
            count toward the out-of-pocket maximum.
          </li>
          <li>
            Other care: you pay in full until the deductible is met, then your coinsurance share, until the
            out-of-pocket maximum is met. After that the plan pays covered care in full.
          </li>
          <li>Care before coverage starts is paid in full by you and counts toward nothing.</li>
        </ol>
        <p className="mt-3 text-stone">Nothing you type here is saved or sent.</p>
      </div>
    </section>
  );
}
