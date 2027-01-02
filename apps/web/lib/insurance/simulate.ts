/**
 * One plan year of health costs, month by month.
 *
 * Arithmetic only, on the numbers passed in. It leaves out prescriptions, care
 * outside the network, services a plan does not cover and premium tax credits.
 */

export type PlanTerms = {
  /** Monthly premium, in dollars. */
  premium: number;
  deductible: number;
  /** The member's share after the deductible, 0 to 100. */
  coinsurancePct: number;
  /** Flat amount for a visit. Zero means a visit is treated like any other care. */
  visitCopay: number;
  /** The most a member pays for covered care in the year. Null means none was entered. */
  oopMax: number | null;
};

export type CareItem = { month: number; kind: 'visit' | 'bill'; amount: number };
export type ScenarioId = 'few' | 'monthly' | 'event';

export type MonthRow = {
  premium: number;
  /** Care the member pays this month, care before coverage included. */
  patientCare: number;
  planPays: number;
  /** What the member has paid so far this year, premiums included. */
  cumulative: number;
};

export type Year = {
  months: MonthRow[];
  totals: {
    patient: number;
    premiums: number;
    care: number;
    planPays: number;
    /** Care paid in full because it came before coverage started. */
    uncovered: number;
    highestMonth: { index: number; amount: number };
  };
  deductibleMetMonth: number | null;
  oopMetMonth: number | null;
};

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** What a Health First Colorado member pays: no premium, no deductible, no co-pays for most services. */
export const HEALTH_FIRST: PlanTerms = { premium: 0, deductible: 0, coinsurancePct: 0, visitCopay: 0, oopMax: null };

const VISIT_MONTHS = [1, 4, 8, 10];
const cents = (n: number) => Math.round(n * 100) / 100;

/** The care in each of the three example years. */
export function scenarioItems(id: ScenarioId, visitCost: number, billAmount: number, billMonth: number): CareItem[] {
  const visit = (month: number): CareItem => ({ month, kind: 'visit', amount: visitCost });
  if (id === 'monthly') return MONTHS.map((_, month) => visit(month));
  const visits = VISIT_MONTHS.map(visit);
  return id === 'event' ? [...visits, { month: billMonth, kind: 'bill', amount: billAmount }] : visits;
}

export function simulate(plan: PlanTerms, items: CareItem[], startMonth: number): Year {
  let deductibleLeft = plan.deductible;
  let oopLeft = plan.oopMax ?? Infinity;
  let cumulative = 0;
  let uncovered = 0;
  let deductibleMetMonth: number | null = null;
  let oopMetMonth: number | null = null;

  const months = MONTHS.map((_, month): MonthRow => {
    const covered = month >= startMonth;
    const premium = covered ? plan.premium : 0;
    let patientCare = 0;
    let planPays = 0;

    for (const item of items.filter((i) => i.month === month)) {
      if (!covered) {
        patientCare += item.amount;
        uncovered += item.amount;
        continue;
      }
      let owed: number;
      if (item.kind === 'visit' && plan.visitCopay > 0) {
        owed = Math.min(plan.visitCopay, item.amount);
      } else {
        const toDeductible = Math.min(item.amount, deductibleLeft);
        deductibleLeft -= toDeductible;
        owed = toDeductible + ((item.amount - toDeductible) * plan.coinsurancePct) / 100;
        if (plan.deductible > 0 && deductibleLeft === 0 && deductibleMetMonth === null) deductibleMetMonth = month;
      }
      const paid = Math.min(owed, oopLeft);
      oopLeft -= paid;
      if (plan.oopMax !== null && oopLeft === 0 && oopMetMonth === null) oopMetMonth = month;
      patientCare += paid;
      planPays += item.amount - paid;
    }

    cumulative += premium + patientCare;
    return { premium: cents(premium), patientCare: cents(patientCare), planPays: cents(planPays), cumulative: cents(cumulative) };
  });

  const sum = (pick: (m: MonthRow) => number) => cents(months.reduce((total, m) => total + pick(m), 0));
  const highest = months.reduce(
    (best, m, index) => (m.premium + m.patientCare > best.amount ? { index, amount: cents(m.premium + m.patientCare) } : best),
    { index: 0, amount: 0 },
  );

  return {
    months,
    totals: {
      patient: cents(cumulative),
      premiums: sum((m) => m.premium),
      care: sum((m) => m.patientCare),
      planPays: sum((m) => m.planPays),
      uncovered: cents(uncovered),
      highestMonth: highest,
    },
    deductibleMetMonth,
    oopMetMonth,
  };
}
