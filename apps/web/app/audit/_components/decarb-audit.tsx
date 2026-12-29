'use client';

import React, { useState, useMemo, type ReactNode } from 'react';
import Link from 'next/link';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Cell,
} from 'recharts';
import {
  Mountain,
  Activity,
  Wind,
  Truck,
  ClipboardCheck,
  ArrowRight,
  ArrowLeft,
  AlertTriangle,
  CheckCircle2,
  Zap,
  Leaf,
  TrendingUp,
  Building2,
  Stethoscope,
  type LucideIcon,
} from 'lucide-react';

import { PALETTE } from '../_lib/palette';
import { FONT_STACK_BODY, FONT_STACK_MONO } from '../_lib/typography';
import '../audit.css';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

type DimKey = 'energy' | 'clinical' | 'supply' | 'transport' | 'governance';
type Horizon = 'quick-win' | 'strategic' | 'long';
type HintTone = 'warn' | 'good' | 'info';

interface Answers {
  hospital_name: string;
  type: string;
  beds: string;
  sqft: string;
  region: string;
  utility: string;
  heating: string;
  solar: string;
  renewable_pct: number;
  bas: string;
  retrofit_pct: number;
  anesthetic: string;
  des_policy: string;
  inhalers: string;
  n2o: string;
  reprocessing: string;
  telehealth: string;
  rmw: string;
  food: string;
  procurement: string;
  water: string;
  fleet: string;
  charging: string;
  commute: string;
  role: string;
  inventory: string;
  commitment: string;
  board: string;
}

interface Recommendation {
  id: string;
  dim: DimKey;
  impact: number;
  effort: number;
  horizon: Horizon;
  title: string;
  body: string;
  co_note?: string;
  human_loop?: string;
  trigger: (a: Answers) => boolean;
}

type ScoredRecommendation = Recommendation & { priority: number };

interface DimensionMeta {
  key: DimKey;
  label: string;
  weight: number;
}

interface LiveHint {
  tone: HintTone;
  text: string;
}

interface DimScores {
  energy: number;
  clinical: number;
  supply: number;
  transport: number;
  governance: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Static config
// ─────────────────────────────────────────────────────────────────────────────

const STEPS: { id: string; label: string; icon: LucideIcon }[] = [
  { id: 'profile', label: 'Facility Profile', icon: Building2 },
  { id: 'energy', label: 'Energy & Buildings', icon: Zap },
  { id: 'clinical', label: 'Clinical Operations', icon: Stethoscope },
  { id: 'supply', label: 'Supply Chain & Waste', icon: Leaf },
  { id: 'transport', label: 'Transportation', icon: Truck },
  { id: 'governance', label: 'Governance & Measurement', icon: ClipboardCheck },
  { id: 'report', label: 'Report', icon: TrendingUp },
];

const UTILITIES = [
  { id: 'xcel', label: 'Xcel Energy (Public Service Co. of CO)' },
  { id: 'tristate', label: 'Tri-State Generation / rural co-op' },
  { id: 'holycross', label: 'Holy Cross Energy' },
  { id: 'poudre', label: 'Poudre Valley REA' },
  { id: 'blackhills', label: 'Black Hills Energy' },
  { id: 'municipal', label: 'Municipal utility (CSU, Longmont, etc.)' },
  { id: 'other', label: 'Other / not sure' },
];

const REGIONS = [
  { id: 'frontrange', label: 'Front Range (Denver–Fort Collins–Pueblo corridor)' },
  { id: 'mountain', label: 'Mountain (resort / high-altitude communities)' },
  { id: 'western', label: 'Western Slope' },
  { id: 'plains', label: 'Eastern Plains' },
  { id: 'san_luis', label: 'San Luis Valley / Southern Colorado' },
];

const TYPES = [
  { id: 'cah', label: 'Critical Access Hospital' },
  { id: 'community', label: 'Community Hospital' },
  { id: 'academic', label: 'Academic Medical Center' },
  { id: 'specialty', label: "Specialty / Children's / Rehab" },
  { id: 'system', label: 'System / Multi-site' },
];

const DIMENSIONS: DimensionMeta[] = [
  { key: 'energy', label: 'Energy & Buildings', weight: 0.3 },
  { key: 'clinical', label: 'Clinical Ops', weight: 0.22 },
  { key: 'supply', label: 'Supply & Waste', weight: 0.18 },
  { key: 'transport', label: 'Transportation', weight: 0.1 },
  { key: 'governance', label: 'Governance', weight: 0.2 },
];

const RECS: Recommendation[] = [
  {
    id: 'desflurane',
    dim: 'clinical',
    impact: 5,
    effort: 1,
    horizon: 'quick-win',
    title: 'Remove desflurane from formulary (or restrict to named-patient)',
    body: "Desflurane has ~2,540× the global warming potential of CO₂ over 100 years and ~20× that of sevoflurane. Clinical outcomes for sevoflurane and TIVA are equivalent for the vast majority of cases. A single OR day of desflurane can rival the emissions of an anesthesiologist's annual commute.",
    co_note:
      'UCHealth and Denver Health have publicly reported formulary changes; peer case studies are available through the Colorado Hospital Association sustainability working group.',
    human_loop:
      'Anesthesiology leadership owns the decision. Decarbonization is the frame; clinical judgment is the gate.',
    trigger: (a) => a.anesthetic === 'mostly_des' || a.anesthetic === 'mixed' || a.des_policy === 'none',
  },
  {
    id: 'nitrous_leak_audit',
    dim: 'clinical',
    impact: 4,
    effort: 2,
    horizon: 'quick-win',
    title: 'Audit central N₂O manifold for leakage',
    body: 'Studies at multiple academic centers have found central N₂O pipeline losses of 70–95%+ — meaning almost none reaches the patient. Decommissioning central supply in favor of portable cylinders at point of use often cuts N₂O emissions by an order of magnitude without affecting L&D or procedural use.',
    co_note:
      'Colorado facilities should pair the audit with reconciliation against purchase records before investing in abatement tech.',
    human_loop: 'L&D and pediatric anesthesia teams must be consulted — N₂O still has legitimate clinical indications.',
    trigger: (a) => a.n2o === 'high' || a.n2o === 'standard',
  },
  {
    id: 'dpi_first',
    dim: 'clinical',
    impact: 3,
    effort: 2,
    horizon: 'quick-win',
    title: 'Adopt DPI-first inhaler prescribing protocol',
    body: 'Metered-dose inhalers (MDIs) use HFA propellants with GWPs of 1,300–3,350. Dry powder inhalers (DPIs) are propellant-free and clinically equivalent for most adult patients who can generate adequate inspiratory flow.',
    co_note:
      'Coordinate with pharmacy and respiratory therapy; ensure spacer access for populations (pediatrics, severe COPD) who require MDIs.',
    human_loop: 'This is a prescriber-level protocol, not a mandate. Patient suitability must be assessed individually.',
    trigger: (a) => a.inhalers === 'mdi' || a.inhalers === 'mixed',
  },
  {
    id: 'heat_pump_transition',
    dim: 'energy',
    impact: 5,
    effort: 5,
    horizon: 'strategic',
    title: 'Plan phased transition off natural gas for space & water heating',
    body: "Combustion on site is typically the single largest Scope 1 source for a Colorado hospital. Cold-climate air-source and ground-source heat pumps are now viable down to –15°F with proper design, and Xcel's electric grid is on a path to ~80% clean by 2030 — meaning electrified heat gets cleaner every year without further action.",
    co_note:
      "Xcel's Clean Heat Plan and Beneficial Electrification programs offer rebates; the Colorado Energy Office's Clean Energy Plan grants can co-fund feasibility studies. Mountain-region facilities should model peak-day resilience carefully.",
    human_loop:
      'Clinical operations leaders must sign off on any envelope or system change that touches isolation rooms, ORs, or pharmacy compounding.',
    trigger: (a) => a.heating === 'gas' || a.heating === 'mixed' || a.heating === 'steam',
  },
  {
    id: 'bas_optimization',
    dim: 'energy',
    impact: 4,
    effort: 2,
    horizon: 'quick-win',
    title: 'Commission advanced BAS optimization / fault detection',
    body: 'Most hospital HVAC runs 24/7 at design conditions it rarely needs. Advanced analytics on an existing BAS — air-change right-sizing in non-critical spaces, schedule optimization, fault detection — typically finds 10–25% energy savings with payback under two years.',
    co_note:
      "The Colorado Energy Office's C-PACE program can finance commissioning and controls upgrades with zero up-front cost.",
    human_loop:
      'Infection prevention must approve any change to pressurization or air-change rates. This is a place where automated optimization without human review is a hard no.',
    trigger: (a) => a.bas === 'manual' || a.bas === 'scheduled',
  },
  {
    id: 'onsite_solar',
    dim: 'energy',
    impact: 3,
    effort: 3,
    horizon: 'strategic',
    title: 'Evaluate on-site solar + storage (resilience + emissions)',
    body: "Colorado's solar resource is among the best in the US. A rooftop or parking-canopy array paired with battery storage hedges against both grid emissions and wildfire-driven outages — and qualifies for the IRA's elevated ITC tier when sited on brownfields or in energy communities.",
    co_note:
      "Confirm utility-specific interconnection rules (Xcel's net-metering cap vs. Holy Cross's distributed generation program differ materially). REA territories often have more flexible parallel-generation terms.",
    human_loop:
      "Emergency power planning — including NFPA 110 compliance — stays with facilities engineering. Storage augments, doesn't replace, the backup genset strategy.",
    trigger: (a) => a.solar === 'none' || a.solar === 'small',
  },
  {
    id: 'ppa_green_tariff',
    dim: 'energy',
    impact: 4,
    effort: 2,
    horizon: 'quick-win',
    title: 'Subscribe to utility green tariff or execute a PPA',
    body: "Renewable electricity procurement is the fastest path to Scope 2 reduction for most hospitals. Xcel's Renewable*Connect and Windsource cover material loads today; large systems can structure virtual PPAs with Colorado wind or solar projects.",
    co_note:
      'Be precise about claims: bundled RECs from Colorado-sited projects are defensible; unbundled national RECs are not. Match hourly where possible.',
    human_loop:
      'Finance and procurement drive the contract, but clinical operations must understand any demand-response provisions.',
    trigger: (a) => (a.renewable_pct ?? 0) < 40,
  },
  {
    id: 'rmw_segregation',
    dim: 'supply',
    impact: 4,
    effort: 1,
    horizon: 'quick-win',
    title: 'Re-train staff on RMW segregation',
    body: 'Regulated medical waste is 5–10× more expensive and more emissions-intensive to dispose of than solid waste. The typical hospital over-segregates by 2–4×. A 90-day re-training + bin-signage overhaul routinely cuts RMW volume by 30% with no clinical risk.',
    co_note:
      "Colorado's CDPHE solid waste regulations (6 CCR 1007-2, Part 1) provide the definitional backbone — ensure your definitions don't over-reach.",
    human_loop:
      'Infection prevention and environmental services co-own this. No shortcuts on sharps or pathological waste.',
    trigger: (a) => a.rmw === 'high' || a.rmw === 'medium' || a.rmw === 'unknown',
  },
  {
    id: 'food_plantforward',
    dim: 'supply',
    impact: 3,
    effort: 2,
    horizon: 'quick-win',
    title: 'Shift cafeteria and patient menus plant-forward by default',
    body: 'Food is typically 10–15% of hospital Scope 3. Default-plant menus (where plant entrées are the first option and animal products are available on request) can cut food-related emissions 25%+ without reducing patient satisfaction scores in published studies.',
    co_note:
      "Colorado's strong local agriculture network — Western Slope orchards, San Luis Valley produce, Front Range dairies — supports regional procurement that cuts transport emissions and supports state farm economies.",
    human_loop: 'Clinical nutrition owns therapeutic diets; this applies to discretionary menus.',
    trigger: (a) => a.food === 'none' || a.food === 'offered',
  },
  {
    id: 'reprocessing',
    dim: 'supply',
    impact: 3,
    effort: 3,
    horizon: 'strategic',
    title: 'Expand single-use device reprocessing program',
    body: 'FDA-regulated third-party reprocessing of eligible single-use devices (many endoscopic and cardiac devices, pulse-ox sensors, etc.) cuts supply emissions and is typically 40–60% cheaper than new. A mature program saves mid-size hospitals $1–3M per year.',
    co_note: 'Partner with a reprocessor with FDA 510(k)-cleared devices only; document chain of custody.',
    human_loop:
      'Clinical leaders must own device selection. Reprocessing is only acceptable for devices cleared for it — full stop.',
    trigger: (a) => a.reprocessing === 'none' || a.reprocessing === 'limited',
  },
  {
    id: 'fleet_ev',
    dim: 'transport',
    impact: 2,
    effort: 3,
    horizon: 'strategic',
    title: 'Electrify light-duty fleet and add charging infrastructure',
    body: 'Hospital light-duty fleets (sedans, shuttles, some service vans) are strong EV candidates. Add Level 2 chargers for staff and patients to capture the commuting co-benefit and improve recruitment.',
    co_note:
      "Colorado's Clean Transportation Enterprise grants and Xcel's EV Supply Infrastructure program can cover 50–80% of charger install costs.",
    human_loop:
      'Ambulance and heavy-duty fleet decisions are separate conversations — battery-electric ambulances are not yet ready for most CO service models.',
    trigger: (a) => a.fleet === 'none' || a.fleet === 'low',
  },
  {
    id: 'telehealth_expand',
    dim: 'clinical',
    impact: 2,
    effort: 2,
    horizon: 'quick-win',
    title: 'Expand telehealth where clinically appropriate',
    body: "For Colorado's rural and mountain populations, telehealth visits displace high-mileage patient travel — often 100+ round-trip miles. Emissions benefit is real but secondary to the access benefit.",
    co_note:
      'Pair with the Colorado Telehealth Network for rural connectivity. Remember that broadband gaps are still real in parts of the Western Slope and plains.',
    human_loop:
      'Clinician judgment on what warrants in-person care is non-negotiable. This is a tool, not a substitution rule.',
    trigger: (a) => a.telehealth === 'low' || a.telehealth === 'mid',
  },
  {
    id: 'ghg_inventory',
    dim: 'governance',
    impact: 5,
    effort: 2,
    horizon: 'quick-win',
    title: 'Build a Scope 1+2+3 GHG inventory you actually trust',
    body: "You cannot manage what you do not measure. A defensible inventory following the GHG Protocol's Corporate Standard is the foundation for every other decision — and it's a prerequisite for the HHS Climate Pledge, Joint Commission's upcoming sustainability requirements, and most grant funding.",
    co_note:
      'Denver facilities over 25,000 sqft are already subject to Energize Denver benchmarking; statewide Reg 28 applies to commercial buildings >50,000 sqft. You likely have more data than you think.',
    human_loop: 'Data quality over false precision. Document every assumption. A good inventory invites scrutiny.',
    trigger: (a) => a.inventory === 'none' || a.inventory === 'scope12',
  },
  {
    id: 'sustainability_role',
    dim: 'governance',
    impact: 4,
    effort: 2,
    horizon: 'quick-win',
    title: 'Fund a dedicated sustainability role (or fractional equivalent)',
    body: "Climate work is cross-functional by nature; without a named owner, it dies in everyone's someday-pile. A full-time director, a fractional lead, or a rotating-chair committee with protected time all work — absent ownership does not.",
    co_note:
      'Several Colorado health systems have pooled fractional sustainability capacity across member hospitals; the Colorado Hospital Association can facilitate introductions.',
    human_loop: 'This is an organizational design question, not a climate question. Treat it as such.',
    trigger: (a) => a.role === 'none' || a.role === 'parttime',
  },
  {
    id: 'wildfire_resilience',
    dim: 'energy',
    impact: 3,
    effort: 3,
    horizon: 'strategic',
    title: 'Integrate wildfire-smoke resilience into HVAC & outage planning',
    body: 'Colorado wildfire seasons now produce multi-week PM2.5 events that strain hospital HVAC and create surge demand from respiratory patients. Upgraded filtration (MERV-16 or HEPA in key zones), pressurization strategies, and resilient backup power are climate adaptation wins with day-one patient benefit.',
    co_note:
      "The Colorado Resiliency Office's CDR funding and FEMA BRIC grants can co-fund adaptation projects. Coordinate with your regional healthcare coalition.",
    human_loop:
      'Infection prevention and facilities engineering co-own filtration strategy. Patient vulnerability mapping should inform prioritization.',
    trigger: (a) => a.region !== 'plains' && a.region !== '',
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// Scoring
// ─────────────────────────────────────────────────────────────────────────────

function scoreEnergy(a: Answers): number {
  let s = 0;
  let n = 0;
  const heatingMap: Record<string, number> = { gas: 10, mixed: 30, steam: 25, electric_resist: 45, heat_pump: 90 };
  if (a.heating) {
    s += heatingMap[a.heating] ?? 20;
    n++;
  }
  const solarMap: Record<string, number> = { none: 10, small: 40, medium: 70, large: 95 };
  if (a.solar) {
    s += solarMap[a.solar] ?? 20;
    n++;
  }
  if (a.renewable_pct !== undefined) {
    s += Math.min(100, a.renewable_pct);
    n++;
  }
  const basMap: Record<string, number> = { manual: 15, scheduled: 50, advanced: 90 };
  if (a.bas) {
    s += basMap[a.bas] ?? 20;
    n++;
  }
  if (a.retrofit_pct !== undefined) {
    s += Math.min(100, a.retrofit_pct * 1.2);
    n++;
  }
  return n ? s / n : 0;
}

function scoreClinical(a: Answers): number {
  let s = 0;
  let n = 0;
  const anMap: Record<string, number> = { mostly_des: 5, mixed: 35, mostly_sevo: 75, tiva: 95 };
  if (a.anesthetic) {
    s += anMap[a.anesthetic] ?? 20;
    n++;
  }
  const desMap: Record<string, number> = { none: 10, discouraged: 55, removed: 95 };
  if (a.des_policy) {
    s += desMap[a.des_policy] ?? 20;
    n++;
  }
  const inhMap: Record<string, number> = { mdi: 15, mixed: 50, dpi: 90 };
  if (a.inhalers) {
    s += inhMap[a.inhalers] ?? 20;
    n++;
  }
  const n2oMap: Record<string, number> = { high: 15, standard: 45, low: 90 };
  if (a.n2o) {
    s += n2oMap[a.n2o] ?? 20;
    n++;
  }
  const repMap: Record<string, number> = { none: 10, limited: 45, robust: 90 };
  if (a.reprocessing) {
    s += repMap[a.reprocessing] ?? 20;
    n++;
  }
  const teleMap: Record<string, number> = { low: 25, mid: 60, high: 90 };
  if (a.telehealth) {
    s += teleMap[a.telehealth] ?? 20;
    n++;
  }
  return n ? s / n : 0;
}

function scoreSupply(a: Answers): number {
  let s = 0;
  let n = 0;
  const rmwMap: Record<string, number> = { high: 15, medium: 45, low: 90, unknown: 20 };
  if (a.rmw) {
    s += rmwMap[a.rmw] ?? 20;
    n++;
  }
  const foodMap: Record<string, number> = { none: 10, offered: 45, default: 90 };
  if (a.food) {
    s += foodMap[a.food] ?? 20;
    n++;
  }
  const procMap: Record<string, number> = { none: 15, develop: 55, active: 90 };
  if (a.procurement) {
    s += procMap[a.procurement] ?? 20;
    n++;
  }
  const waterMap: Record<string, number> = { none: 20, basic: 55, advanced: 90 };
  if (a.water) {
    s += waterMap[a.water] ?? 20;
    n++;
  }
  return n ? s / n : 0;
}

function scoreTransport(a: Answers): number {
  let s = 0;
  let n = 0;
  const fleetMap: Record<string, number> = { none: 15, low: 45, mid: 70, high: 95 };
  if (a.fleet) {
    s += fleetMap[a.fleet] ?? 20;
    n++;
  }
  const chargeMap: Record<string, number> = { none: 15, some: 55, widespread: 90 };
  if (a.charging) {
    s += chargeMap[a.charging] ?? 20;
    n++;
  }
  const commMap: Record<string, number> = { none: 15, subsidy: 55, full: 90 };
  if (a.commute) {
    s += commMap[a.commute] ?? 20;
    n++;
  }
  return n ? s / n : 0;
}

function scoreGovernance(a: Answers): number {
  let s = 0;
  let n = 0;
  const roleMap: Record<string, number> = { none: 15, parttime: 45, fulltime: 80, team: 95 };
  if (a.role) {
    s += roleMap[a.role] ?? 20;
    n++;
  }
  const invMap: Record<string, number> = { none: 10, scope12: 55, all: 95 };
  if (a.inventory) {
    s += invMap[a.inventory] ?? 20;
    n++;
  }
  const commitMap: Record<string, number> = { none: 20, internal: 55, public: 90 };
  if (a.commitment) {
    s += commitMap[a.commitment] ?? 20;
    n++;
  }
  const boardMap: Record<string, number> = { none: 20, committee: 60, kpi: 95 };
  if (a.board) {
    s += boardMap[a.board] ?? 20;
    n++;
  }
  return n ? s / n : 0;
}

function computeScores(a: Answers): { dim: DimScores; overall: number } {
  const dim: DimScores = {
    energy: Math.round(scoreEnergy(a)),
    clinical: Math.round(scoreClinical(a)),
    supply: Math.round(scoreSupply(a)),
    transport: Math.round(scoreTransport(a)),
    governance: Math.round(scoreGovernance(a)),
  };
  const overall = Math.round(DIMENSIONS.reduce((acc, d) => acc + dim[d.key] * d.weight, 0));
  return { dim, overall };
}

// ─────────────────────────────────────────────────────────────────────────────
// Atoms
// ─────────────────────────────────────────────────────────────────────────────

const Label = ({ children, hint }: { children: ReactNode; hint?: string }) => (
  <div className="mb-3">
    <div
      className="audit-mono uppercase"
      style={{ fontSize: 11, letterSpacing: '0.14em', color: PALETTE.stone }}
    >
      {children}
    </div>
    {hint && <div className="audit-body" style={{ fontSize: 13, color: PALETTE.stone, marginTop: 4 }}>{hint}</div>}
  </div>
);

const OptionCard = ({
  selected,
  onClick,
  children,
  sub,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
  sub?: string;
}) => (
  <button
    onClick={onClick}
    className={`audit-optcard audit-focus-ring text-left w-full px-4 py-3 rounded-sm ${selected ? 'audit-selected' : ''}`}
    style={{ background: PALETTE.paper }}
  >
    <div className="audit-body" style={{ fontWeight: 500, color: PALETTE.slate, fontSize: 14 }}>
      {children}
    </div>
    {sub && <div className="audit-body" style={{ fontSize: 12, color: PALETTE.stone, marginTop: 3 }}>{sub}</div>}
  </button>
);

const TextInput = ({
  value,
  onChange,
  placeholder,
  type = 'text',
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}) => (
  <input
    value={value ?? ''}
    onChange={(e) => onChange(e.target.value)}
    placeholder={placeholder}
    type={type}
    className="audit-focus-ring audit-body w-full px-4 py-3 rounded-sm"
    style={{ border: `1px solid ${PALETTE.line}`, background: PALETTE.paper, fontSize: 14, color: PALETTE.slate }}
  />
);

const Slider = ({
  value,
  onChange,
  min = 0,
  max = 100,
  suffix = '%',
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  suffix?: string;
}) => (
  <div>
    <div className="flex items-baseline justify-between mb-2">
      <span className="audit-mono" style={{ fontSize: 24, color: PALETTE.forest, fontWeight: 500 }}>
        {value ?? 0}
        <span style={{ fontSize: 14, color: PALETTE.stone, marginLeft: 4 }}>{suffix}</span>
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      value={value ?? 0}
      onChange={(e) => onChange(parseInt(e.target.value, 10))}
      className="w-full audit-focus-ring"
      style={{ accentColor: PALETTE.forest }}
    />
  </div>
);

// ─────────────────────────────────────────────────────────────────────────────
// Top-level component
// ─────────────────────────────────────────────────────────────────────────────

const INITIAL_ANSWERS: Answers = {
  hospital_name: '',
  type: '',
  beds: '',
  sqft: '',
  region: '',
  utility: '',
  heating: '',
  solar: '',
  renewable_pct: 0,
  bas: '',
  retrofit_pct: 0,
  anesthetic: '',
  des_policy: '',
  inhalers: '',
  n2o: '',
  reprocessing: '',
  telehealth: '',
  rmw: '',
  food: '',
  procurement: '',
  water: '',
  fleet: '',
  charging: '',
  commute: '',
  role: '',
  inventory: '',
  commitment: '',
  board: '',
};

export function DecarbAudit() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>(INITIAL_ANSWERS);
  const [recFilter, setRecFilter] = useState('all');

  const update = (patch: Partial<Answers>) => setAnswers((a) => ({ ...a, ...patch }));
  const { dim: dimScores, overall } = useMemo(() => computeScores(answers), [answers]);

  const liveHints: LiveHint[] = useMemo(() => {
    const hints: LiveHint[] = [];
    if (answers.anesthetic === 'mostly_des') {
      hints.push({
        tone: 'warn',
        text: 'Desflurane is ~20× more climate-intensive than sevoflurane. Biggest single clinical lever.',
      });
    }
    if (answers.heating === 'gas' && answers.region === 'mountain') {
      hints.push({
        tone: 'info',
        text: "Mountain facilities: cold-climate heat pumps need careful sizing — don't skip a Manual J.",
      });
    }
    if ((answers.renewable_pct ?? 0) >= 80) {
      hints.push({
        tone: 'good',
        text: 'Strong Scope 2 position. Focus attention on Scope 1 (combustion) and Scope 3 next.',
      });
    }
    return hints;
  }, [answers]);

  const activeRecs: ScoredRecommendation[] = useMemo(() => {
    return RECS.filter((r) => r.trigger(answers))
      .map((r) => ({ ...r, priority: r.impact * 2 - r.effort + (r.horizon === 'quick-win' ? 2 : 0) }))
      .sort((a, b) => b.priority - a.priority);
  }, [answers]);

  const filteredRecs: ScoredRecommendation[] = useMemo(() => {
    if (recFilter === 'all') return activeRecs;
    if (recFilter === 'quick') return activeRecs.filter((r) => r.horizon === 'quick-win');
    if (recFilter === 'strategic') return activeRecs.filter((r) => r.horizon === 'strategic');
    return activeRecs.filter((r) => r.dim === recFilter);
  }, [activeRecs, recFilter]);

  const canAdvance = useMemo(() => {
    if (step === 0) return Boolean(answers.hospital_name && answers.type && answers.region);
    if (step === 1) return Boolean(answers.heating && answers.solar && answers.bas);
    if (step === 2) return Boolean(answers.anesthetic && answers.inhalers && answers.n2o && answers.reprocessing);
    if (step === 3) return Boolean(answers.rmw && answers.food && answers.procurement);
    if (step === 4) return Boolean(answers.fleet && answers.commute);
    if (step === 5) return Boolean(answers.role && answers.inventory && answers.commitment);
    return true;
  }, [step, answers]);

  return (
    <div
      className="audit-topo-bg min-h-screen audit-body"
      style={{ background: PALETTE.bone, color: PALETTE.slate }}
    >
      <div className="max-w-6xl mx-auto px-6 py-10">
        <Header />
        <StepNav step={step} setStep={setStep} />
        <div className="mt-8">
          {step === 0 && <ProfileStep answers={answers} update={update} />}
          {step === 1 && <EnergyStep answers={answers} update={update} />}
          {step === 2 && <ClinicalStep answers={answers} update={update} />}
          {step === 3 && <SupplyStep answers={answers} update={update} />}
          {step === 4 && <TransportStep answers={answers} update={update} />}
          {step === 5 && <GovernanceStep answers={answers} update={update} />}
          {step === 6 && (
            <Report
              answers={answers}
              dimScores={dimScores}
              overall={overall}
              recs={filteredRecs}
              allRecs={activeRecs}
              recFilter={recFilter}
              setRecFilter={setRecFilter}
            />
          )}
        </div>
        {step < 6 && liveHints.length > 0 && <LiveHints hints={liveHints} />}
        {step < 6 && <StepControls step={step} setStep={setStep} canAdvance={canAdvance} />}
        <AuditFooter />
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Header — rebranded "Vital Signs"
// The title uses a stable display string ("Vital Signs") with a swappable
// subtitle/eyebrow. Future regional editions ("Vital Signs: Mountain West",
// etc.) should swap only the eyebrow line below.
// ─────────────────────────────────────────────────────────────────────────────
function Header() {
  return (
    <div className="audit-rise">
      <div className="flex items-center gap-2 mb-4">
        <Mountain size={18} style={{ color: PALETTE.forest }} />
        <span
          className="audit-mono uppercase"
          style={{ fontSize: 11, letterSpacing: '0.18em', color: PALETTE.stone }}
        >
          Lighthouse HLTH · Colorado Edition
        </span>
      </div>
      <h1
        className="audit-display"
        style={{
          fontSize: 48,
          lineHeight: 1.05,
          color: PALETTE.forest,
          fontWeight: 500,
          fontVariationSettings: '"opsz" 96, "SOFT" 50',
          maxWidth: 820,
        }}
      >
        Vital Signs
      </h1>
      {/* Swappable subtitle — change this line for regional editions
          (e.g. "Vital Signs: Mountain West" → eyebrow becomes "A Pacific
          Northwest Hospital Climate Audit"). */}
      <p
        className="audit-display"
        style={{
          fontStyle: 'italic',
          fontSize: 22,
          color: PALETTE.moss,
          marginTop: 10,
          maxWidth: 720,
        }}
      >
        A Colorado Hospital Climate Audit
      </p>
      <p
        className="audit-body"
        style={{ fontSize: 16, color: PALETTE.stone, maxWidth: 680, marginTop: 14, lineHeight: 1.5 }}
      >
        A pragmatic, clinically-aware assessment for sustainability officers, facilities leaders, and executive
        sponsors. Built for Colorado&apos;s regulatory reality, utility mix, and climate exposure — with a bias toward
        the levers that actually move tons of CO₂e, not the ones that look best in the annual report.
      </p>
      <div className="mt-6 mb-8" style={{ height: 1, background: PALETTE.line }} />
    </div>
  );
}

function StepNav({ step, setStep }: { step: number; setStep: (n: number) => void }) {
  return (
    <div className="flex flex-wrap gap-1 items-center" style={{ rowGap: 8 }}>
      {STEPS.map((s, i) => {
        const Icon = s.icon;
        const active = i === step;
        const done = i < step;
        return (
          <React.Fragment key={s.id}>
            <button
              onClick={() => setStep(i)}
              className="audit-focus-ring flex items-center gap-2 px-3 py-2 rounded-sm"
              style={{
                background: active ? PALETTE.forest : 'transparent',
                color: active ? PALETTE.bone : done ? PALETTE.forest : PALETTE.stone,
                border: active ? 'none' : `1px solid ${done ? PALETTE.moss : PALETTE.line}`,
                cursor: 'pointer',
              }}
            >
              <Icon size={14} />
              <span className="audit-mono uppercase" style={{ fontSize: 10, letterSpacing: '0.12em' }}>
                0{i + 1}
              </span>
              <span className="audit-body" style={{ fontSize: 13 }}>
                {s.label}
              </span>
            </button>
            {i < STEPS.length - 1 && <div style={{ width: 12, height: 1, background: PALETTE.line }} />}
          </React.Fragment>
        );
      })}
    </div>
  );
}

function StepControls({
  step,
  setStep,
  canAdvance,
}: {
  step: number;
  setStep: (n: number) => void;
  canAdvance: boolean;
}) {
  return (
    <div className="flex justify-between items-center mt-10 pt-6 audit-hairline border-t">
      <button
        onClick={() => setStep(Math.max(0, step - 1))}
        disabled={step === 0}
        className="audit-focus-ring flex items-center gap-2 px-4 py-2"
        style={{
          color: step === 0 ? PALETTE.line : PALETTE.stone,
          background: 'transparent',
          border: 'none',
          cursor: step === 0 ? 'default' : 'pointer',
        }}
      >
        <ArrowLeft size={16} /> <span className="audit-body" style={{ fontSize: 14 }}>Back</span>
      </button>
      <button
        onClick={() => setStep(Math.min(STEPS.length - 1, step + 1))}
        disabled={!canAdvance}
        className="audit-focus-ring flex items-center gap-2 px-5 py-3 rounded-sm"
        style={{
          background: canAdvance ? PALETTE.forest : PALETTE.line,
          color: PALETTE.bone,
          border: 'none',
          cursor: canAdvance ? 'pointer' : 'default',
        }}
      >
        <span className="audit-mono uppercase" style={{ fontSize: 11, letterSpacing: '0.14em' }}>
          {step === 5 ? 'Generate Report' : 'Continue'}
        </span>
        <ArrowRight size={16} />
      </button>
    </div>
  );
}

function AuditFooter() {
  return (
    <div className="mt-16 pt-6 audit-hairline border-t">
      <div className="flex flex-wrap gap-4 justify-between items-baseline">
        <div
          className="audit-mono uppercase"
          style={{ fontSize: 10, letterSpacing: '0.16em', color: PALETTE.stone }}
        >
          Lighthouse HLTH · Colorado Edition
        </div>
        <div
          className="audit-body"
          style={{ fontSize: 12, color: PALETTE.stone, maxWidth: 520, textAlign: 'right' }}
        >
          This tool estimates qualitative direction, not regulatory-grade inventories. Pair it with a GHG Protocol
          inventory before committing to public targets. Human review is required for any clinical change.
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Steps
// ─────────────────────────────────────────────────────────────────────────────

interface StepProps {
  answers: Answers;
  update: (patch: Partial<Answers>) => void;
}

function ProfileStep({ answers, update }: StepProps) {
  return (
    <div className="audit-rise">
      <SectionHeader
        eyebrow="Step 01"
        title="Tell us about the facility"
        sub="Context sets the bar. A critical-access hospital in Leadville faces different constraints than an academic center in Aurora."
      />
      <div className="grid md:grid-cols-2 gap-6 mt-8">
        <div>
          <Label>Hospital / Facility name</Label>
          <TextInput
            value={answers.hospital_name}
            onChange={(v) => update({ hospital_name: v })}
            placeholder="e.g., Grand River Health"
          />
        </div>
        <div>
          <Label>Licensed beds</Label>
          <TextInput
            value={answers.beds}
            onChange={(v) => update({ beds: v })}
            placeholder="e.g., 180"
            type="number"
          />
        </div>
        <div>
          <Label>Conditioned square footage</Label>
          <TextInput
            value={answers.sqft}
            onChange={(v) => update({ sqft: v })}
            placeholder="e.g., 450000"
            type="number"
          />
        </div>
        <div>
          <Label>Electric utility</Label>
          <select
            value={answers.utility}
            onChange={(e) => update({ utility: e.target.value })}
            className="audit-focus-ring audit-body w-full px-4 py-3 rounded-sm"
            style={{ border: `1px solid ${PALETTE.line}`, background: PALETTE.paper, fontSize: 14, color: PALETTE.slate }}
          >
            <option value="">Select…</option>
            {UTILITIES.map((u) => (
              <option key={u.id} value={u.id}>
                {u.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="mt-8">
        <Label>Facility type</Label>
        <div className="grid md:grid-cols-3 gap-3 mt-2">
          {TYPES.map((t) => (
            <OptionCard key={t.id} selected={answers.type === t.id} onClick={() => update({ type: t.id })}>
              {t.label}
            </OptionCard>
          ))}
        </div>
      </div>
      <div className="mt-8">
        <Label hint="Regional climate drives both emissions profile and resilience needs.">Primary region</Label>
        <div className="grid md:grid-cols-2 gap-3 mt-2">
          {REGIONS.map((r) => (
            <OptionCard key={r.id} selected={answers.region === r.id} onClick={() => update({ region: r.id })}>
              {r.label}
            </OptionCard>
          ))}
        </div>
      </div>
    </div>
  );
}

function EnergyStep({ answers, update }: StepProps) {
  return (
    <div className="audit-rise">
      <SectionHeader
        eyebrow="Step 02"
        title="Energy & Buildings"
        sub="The single largest lever in most hospitals. Scope 1 (combustion) and Scope 2 (electricity) together typically account for 60–75% of operational emissions."
      />
      <div className="mt-8">
        <Label>Primary space-heating source</Label>
        <div className="grid md:grid-cols-2 gap-3">
          <OptionCard
            selected={answers.heating === 'gas'}
            onClick={() => update({ heating: 'gas' })}
            sub="Typical of 1990s+ Colorado hospitals"
          >
            Natural gas boilers (central plant)
          </OptionCard>
          <OptionCard
            selected={answers.heating === 'steam'}
            onClick={() => update({ heating: 'steam' })}
            sub="District or on-site steam"
          >
            Steam (district or on-site)
          </OptionCard>
          <OptionCard selected={answers.heating === 'mixed'} onClick={() => update({ heating: 'mixed' })}>
            Mixed — gas + some electric
          </OptionCard>
          <OptionCard
            selected={answers.heating === 'electric_resist'}
            onClick={() => update({ heating: 'electric_resist' })}
          >
            Electric resistance (limited)
          </OptionCard>
          <OptionCard
            selected={answers.heating === 'heat_pump'}
            onClick={() => update({ heating: 'heat_pump' })}
            sub="Air-source or ground-source heat pumps"
          >
            Heat pumps (partial or full)
          </OptionCard>
        </div>
      </div>
      <div className="grid md:grid-cols-2 gap-8 mt-8">
        <div>
          <Label>On-site solar</Label>
          <div className="grid gap-3">
            <OptionCard selected={answers.solar === 'none'} onClick={() => update({ solar: 'none' })}>
              None
            </OptionCard>
            <OptionCard
              selected={answers.solar === 'small'}
              onClick={() => update({ solar: 'small' })}
              sub="< 100 kW"
            >
              Small rooftop / pilot
            </OptionCard>
            <OptionCard
              selected={answers.solar === 'medium'}
              onClick={() => update({ solar: 'medium' })}
              sub="100–500 kW"
            >
              Medium array
            </OptionCard>
            <OptionCard
              selected={answers.solar === 'large'}
              onClick={() => update({ solar: 'large' })}
              sub="> 500 kW, carport / ground-mount"
            >
              Large array
            </OptionCard>
          </div>
        </div>
        <div>
          <Label>Building automation maturity</Label>
          <div className="grid gap-3">
            <OptionCard selected={answers.bas === 'manual'} onClick={() => update({ bas: 'manual' })}>
              Largely manual / minimal BAS
            </OptionCard>
            <OptionCard
              selected={answers.bas === 'scheduled'}
              onClick={() => update({ bas: 'scheduled' })}
              sub="BAS with basic scheduling"
            >
              Scheduled BAS
            </OptionCard>
            <OptionCard
              selected={answers.bas === 'advanced'}
              onClick={() => update({ bas: 'advanced' })}
              sub="Analytics, fault detection, optimization"
            >
              Advanced / continuous optimization
            </OptionCard>
          </div>
        </div>
      </div>
      <div className="grid md:grid-cols-2 gap-8 mt-8">
        <div>
          <Label hint="Bundled RECs from Colorado-sited projects, green tariffs, or PPAs.">
            % of electricity from renewables (contracted)
          </Label>
          <Slider value={answers.renewable_pct} onChange={(v) => update({ renewable_pct: v })} />
        </div>
        <div>
          <Label hint="Envelope, windows, mechanical, lighting — anything material.">
            % of facility meaningfully retrofitted in last 10 years
          </Label>
          <Slider value={answers.retrofit_pct} onChange={(v) => update({ retrofit_pct: v })} />
        </div>
      </div>
    </div>
  );
}

function ClinicalStep({ answers, update }: StepProps) {
  return (
    <div className="audit-rise">
      <SectionHeader
        eyebrow="Step 03"
        title="Clinical Operations"
        sub="Anesthetic gases and propellants are highly potent greenhouse gases. These changes are clinically-led, not admin-mandated — but the leverage is extraordinary."
      />
      <HumanLoopBanner>
        Every recommendation in this section is subject to clinical judgment. The goal is to surface lower-carbon
        options for the cases where they&apos;re equivalent — never to constrain care for the cases where they&apos;re
        not.
      </HumanLoopBanner>
      <div className="mt-8">
        <Label>Volatile anesthetic gas mix</Label>
        <div className="grid md:grid-cols-2 gap-3">
          <OptionCard
            selected={answers.anesthetic === 'mostly_des'}
            onClick={() => update({ anesthetic: 'mostly_des' })}
            sub="GWP ~2,540 over 100 yrs"
          >
            Primarily desflurane
          </OptionCard>
          <OptionCard
            selected={answers.anesthetic === 'mixed'}
            onClick={() => update({ anesthetic: 'mixed' })}
          >
            Mixed (des + sevo routinely)
          </OptionCard>
          <OptionCard
            selected={answers.anesthetic === 'mostly_sevo'}
            onClick={() => update({ anesthetic: 'mostly_sevo' })}
            sub="GWP ~130"
          >
            Primarily sevoflurane
          </OptionCard>
          <OptionCard
            selected={answers.anesthetic === 'tiva'}
            onClick={() => update({ anesthetic: 'tiva' })}
            sub="Total IV anesthesia preferred where indicated"
          >
            TIVA-heavy practice
          </OptionCard>
        </div>
      </div>
      <div className="grid md:grid-cols-2 gap-6 mt-8">
        <div>
          <Label>Desflurane formulary policy</Label>
          <div className="grid gap-3">
            <OptionCard
              selected={answers.des_policy === 'none'}
              onClick={() => update({ des_policy: 'none' })}
            >
              No policy
            </OptionCard>
            <OptionCard
              selected={answers.des_policy === 'discouraged'}
              onClick={() => update({ des_policy: 'discouraged' })}
            >
              Discouraged / opt-in
            </OptionCard>
            <OptionCard
              selected={answers.des_policy === 'removed'}
              onClick={() => update({ des_policy: 'removed' })}
              sub="Named-patient only"
            >
              Removed from formulary
            </OptionCard>
          </div>
        </div>
        <div>
          <Label>Nitrous oxide use</Label>
          <div className="grid gap-3">
            <OptionCard
              selected={answers.n2o === 'high'}
              onClick={() => update({ n2o: 'high' })}
              sub="Central pipeline, no leak audit"
            >
              High / routine, central supply
            </OptionCard>
            <OptionCard selected={answers.n2o === 'standard'} onClick={() => update({ n2o: 'standard' })}>
              Standard use
            </OptionCard>
            <OptionCard
              selected={answers.n2o === 'low'}
              onClick={() => update({ n2o: 'low' })}
              sub="Portable cylinders or audited pipeline"
            >
              Point-of-use / audited
            </OptionCard>
          </div>
        </div>
      </div>
      <div className="grid md:grid-cols-2 gap-6 mt-8">
        <div>
          <Label>Inhaler prescribing</Label>
          <div className="grid gap-3">
            <OptionCard
              selected={answers.inhalers === 'mdi'}
              onClick={() => update({ inhalers: 'mdi' })}
              sub="HFA propellants, GWP 1,300–3,350"
            >
              Mostly MDIs
            </OptionCard>
            <OptionCard selected={answers.inhalers === 'mixed'} onClick={() => update({ inhalers: 'mixed' })}>
              Mixed MDI / DPI
            </OptionCard>
            <OptionCard
              selected={answers.inhalers === 'dpi'}
              onClick={() => update({ inhalers: 'dpi' })}
              sub="Where clinically appropriate"
            >
              DPI-first protocol
            </OptionCard>
          </div>
        </div>
        <div>
          <Label>Single-use device reprocessing</Label>
          <div className="grid gap-3">
            <OptionCard
              selected={answers.reprocessing === 'none'}
              onClick={() => update({ reprocessing: 'none' })}
            >
              No program
            </OptionCard>
            <OptionCard
              selected={answers.reprocessing === 'limited'}
              onClick={() => update({ reprocessing: 'limited' })}
            >
              Limited / few categories
            </OptionCard>
            <OptionCard
              selected={answers.reprocessing === 'robust'}
              onClick={() => update({ reprocessing: 'robust' })}
              sub="FDA-cleared third-party partner"
            >
              Robust program
            </OptionCard>
          </div>
        </div>
      </div>
      <div className="mt-8">
        <Label hint="Especially relevant for rural and mountain CO where patients travel significant distances.">
          Telehealth share of outpatient visits
        </Label>
        <div className="grid md:grid-cols-3 gap-3">
          <OptionCard
            selected={answers.telehealth === 'low'}
            onClick={() => update({ telehealth: 'low' })}
            sub="< 5%"
          >
            Minimal
          </OptionCard>
          <OptionCard
            selected={answers.telehealth === 'mid'}
            onClick={() => update({ telehealth: 'mid' })}
            sub="5–20%"
          >
            Moderate
          </OptionCard>
          <OptionCard
            selected={answers.telehealth === 'high'}
            onClick={() => update({ telehealth: 'high' })}
            sub="> 20%"
          >
            Established
          </OptionCard>
        </div>
      </div>
    </div>
  );
}

function SupplyStep({ answers, update }: StepProps) {
  return (
    <div className="audit-rise">
      <SectionHeader
        eyebrow="Step 04"
        title="Supply Chain & Waste"
        sub="Scope 3 is typically 70%+ of total hospital emissions — and the hardest to influence. Start where you have direct operational control."
      />
      <div className="mt-8">
        <Label>Regulated medical waste as % of total waste stream</Label>
        <div className="grid md:grid-cols-2 gap-3">
          <OptionCard
            selected={answers.rmw === 'high'}
            onClick={() => update({ rmw: 'high' })}
            sub="Likely over-segregating"
          >
            {`> 25%`}
          </OptionCard>
          <OptionCard selected={answers.rmw === 'medium'} onClick={() => update({ rmw: 'medium' })}>
            15–25%
          </OptionCard>
          <OptionCard
            selected={answers.rmw === 'low'}
            onClick={() => update({ rmw: 'low' })}
            sub="Strong segregation program"
          >
            {`< 15%`}
          </OptionCard>
          <OptionCard selected={answers.rmw === 'unknown'} onClick={() => update({ rmw: 'unknown' })}>
            Not measured
          </OptionCard>
        </div>
      </div>
      <div className="grid md:grid-cols-2 gap-6 mt-8">
        <div>
          <Label>Cafeteria / patient menu strategy</Label>
          <div className="grid gap-3">
            <OptionCard selected={answers.food === 'none'} onClick={() => update({ food: 'none' })}>
              Conventional menu
            </OptionCard>
            <OptionCard selected={answers.food === 'offered'} onClick={() => update({ food: 'offered' })}>
              Plant options offered
            </OptionCard>
            <OptionCard
              selected={answers.food === 'default'}
              onClick={() => update({ food: 'default' })}
              sub="Animal products opt-in"
            >
              Plant-forward default
            </OptionCard>
          </div>
        </div>
        <div>
          <Label>Sustainable procurement policy</Label>
          <div className="grid gap-3">
            <OptionCard
              selected={answers.procurement === 'none'}
              onClick={() => update({ procurement: 'none' })}
            >
              None
            </OptionCard>
            <OptionCard
              selected={answers.procurement === 'develop'}
              onClick={() => update({ procurement: 'develop' })}
            >
              In development
            </OptionCard>
            <OptionCard
              selected={answers.procurement === 'active'}
              onClick={() => update({ procurement: 'active' })}
              sub="With supplier scorecards"
            >
              Active with KPIs
            </OptionCard>
          </div>
        </div>
      </div>
      <div className="mt-8">
        <Label hint="Particularly material in Colorado — water scarcity is a real-terms constraint, not a compliance exercise.">
          Water efficiency & reclamation
        </Label>
        <div className="grid md:grid-cols-3 gap-3">
          <OptionCard selected={answers.water === 'none'} onClick={() => update({ water: 'none' })}>
            No program
          </OptionCard>
          <OptionCard
            selected={answers.water === 'basic'}
            onClick={() => update({ water: 'basic' })}
            sub="Low-flow fixtures, leak detection"
          >
            Basic
          </OptionCard>
          <OptionCard
            selected={answers.water === 'advanced'}
            onClick={() => update({ water: 'advanced' })}
            sub="Cooling tower recirc, reclaimed water"
          >
            Advanced
          </OptionCard>
        </div>
      </div>
    </div>
  );
}

function TransportStep({ answers, update }: StepProps) {
  return (
    <div className="audit-rise">
      <SectionHeader
        eyebrow="Step 05"
        title="Transportation"
        sub="Smaller than energy or supply chain, but a highly visible lever — both for emissions and for staff recruitment."
      />
      <div className="grid md:grid-cols-2 gap-6 mt-8">
        <div>
          <Label>Light-duty fleet electrification</Label>
          <div className="grid gap-3">
            <OptionCard selected={answers.fleet === 'none'} onClick={() => update({ fleet: 'none' })}>
              No EVs
            </OptionCard>
            <OptionCard selected={answers.fleet === 'low'} onClick={() => update({ fleet: 'low' })} sub="< 25%">
              Low
            </OptionCard>
            <OptionCard
              selected={answers.fleet === 'mid'}
              onClick={() => update({ fleet: 'mid' })}
              sub="25–50%"
            >
              Moderate
            </OptionCard>
            <OptionCard selected={answers.fleet === 'high'} onClick={() => update({ fleet: 'high' })} sub="> 50%">
              High
            </OptionCard>
          </div>
        </div>
        <div>
          <Label>EV charging infrastructure</Label>
          <div className="grid gap-3">
            <OptionCard selected={answers.charging === 'none'} onClick={() => update({ charging: 'none' })}>
              None
            </OptionCard>
            <OptionCard
              selected={answers.charging === 'some'}
              onClick={() => update({ charging: 'some' })}
              sub="Limited staff/patient access"
            >
              Some
            </OptionCard>
            <OptionCard
              selected={answers.charging === 'widespread'}
              onClick={() => update({ charging: 'widespread' })}
              sub="L2 at multiple lots, DCFC"
            >
              Widespread
            </OptionCard>
          </div>
        </div>
      </div>
      <div className="mt-8">
        <Label>Employee commute program</Label>
        <div className="grid md:grid-cols-3 gap-3">
          <OptionCard selected={answers.commute === 'none'} onClick={() => update({ commute: 'none' })}>
            None
          </OptionCard>
          <OptionCard
            selected={answers.commute === 'subsidy'}
            onClick={() => update({ commute: 'subsidy' })}
            sub="RTD EcoPass, parking cash-out"
          >
            Transit subsidy
          </OptionCard>
          <OptionCard
            selected={answers.commute === 'full'}
            onClick={() => update({ commute: 'full' })}
            sub="TDM program with targets"
          >
            Full program
          </OptionCard>
        </div>
      </div>
    </div>
  );
}

function GovernanceStep({ answers, update }: StepProps) {
  return (
    <div className="audit-rise">
      <SectionHeader
        eyebrow="Step 06"
        title="Governance & Measurement"
        sub="Without a named owner and a defensible baseline, everything else is theater. This is the unsexy step that actually matters."
      />
      <div className="grid md:grid-cols-2 gap-6 mt-8">
        <div>
          <Label>Dedicated sustainability ownership</Label>
          <div className="grid gap-3">
            <OptionCard selected={answers.role === 'none'} onClick={() => update({ role: 'none' })}>
              None / part-of-someone&apos;s-role
            </OptionCard>
            <OptionCard selected={answers.role === 'parttime'} onClick={() => update({ role: 'parttime' })}>
              Part-time / fractional
            </OptionCard>
            <OptionCard selected={answers.role === 'fulltime'} onClick={() => update({ role: 'fulltime' })}>
              Full-time director
            </OptionCard>
            <OptionCard
              selected={answers.role === 'team'}
              onClick={() => update({ role: 'team' })}
              sub="Multi-person team"
            >
              Team
            </OptionCard>
          </div>
        </div>
        <div>
          <Label>GHG inventory maturity</Label>
          <div className="grid gap-3">
            <OptionCard selected={answers.inventory === 'none'} onClick={() => update({ inventory: 'none' })}>
              No inventory
            </OptionCard>
            <OptionCard
              selected={answers.inventory === 'scope12'}
              onClick={() => update({ inventory: 'scope12' })}
              sub="Direct + electricity"
            >
              Scope 1 + 2 only
            </OptionCard>
            <OptionCard
              selected={answers.inventory === 'all'}
              onClick={() => update({ inventory: 'all' })}
              sub="With material Scope 3 categories"
            >
              Scope 1 + 2 + 3
            </OptionCard>
          </div>
        </div>
      </div>
      <div className="grid md:grid-cols-2 gap-6 mt-8">
        <div>
          <Label>Public climate commitment</Label>
          <div className="grid gap-3">
            <OptionCard
              selected={answers.commitment === 'none'}
              onClick={() => update({ commitment: 'none' })}
            >
              None
            </OptionCard>
            <OptionCard
              selected={answers.commitment === 'internal'}
              onClick={() => update({ commitment: 'internal' })}
            >
              Internal target
            </OptionCard>
            <OptionCard
              selected={answers.commitment === 'public'}
              onClick={() => update({ commitment: 'public' })}
              sub="HHS Climate Pledge, Race to Zero, SBTi"
            >
              Public, science-based
            </OptionCard>
          </div>
        </div>
        <div>
          <Label>Board-level oversight</Label>
          <div className="grid gap-3">
            <OptionCard selected={answers.board === 'none'} onClick={() => update({ board: 'none' })}>
              None
            </OptionCard>
            <OptionCard selected={answers.board === 'committee'} onClick={() => update({ board: 'committee' })}>
              Board committee
            </OptionCard>
            <OptionCard
              selected={answers.board === 'kpi'}
              onClick={() => update({ board: 'kpi' })}
              sub="Tracked at board level"
            >
              Board-level KPI
            </OptionCard>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Report
// ─────────────────────────────────────────────────────────────────────────────

interface ReportProps {
  answers: Answers;
  dimScores: DimScores;
  overall: number;
  recs: ScoredRecommendation[];
  allRecs: ScoredRecommendation[];
  recFilter: string;
  setRecFilter: (s: string) => void;
}

function Report({ answers, dimScores, overall, recs, allRecs, recFilter, setRecFilter }: ReportProps) {
  const radarData = DIMENSIONS.map((d) => ({ axis: d.label, score: dimScores[d.key] }));
  const maturityLabel =
    overall >= 75
      ? 'Leading'
      : overall >= 55
        ? 'Advanced'
        : overall >= 35
          ? 'Progressing'
          : overall >= 20
            ? 'Emerging'
            : 'Foundational';
  const barData = DIMENSIONS.map((d) => ({ name: d.label, score: dimScores[d.key] }));
  const quickWinCount = allRecs.filter((r) => r.horizon === 'quick-win').length;
  const strategicCount = allRecs.filter((r) => r.horizon === 'strategic').length;

  return (
    <div className="audit-rise">
      <SectionHeader
        eyebrow="Report · generated live"
        title={`${answers.hospital_name || 'Your facility'} · Decarbonization Profile`}
        sub="Findings are directional. Use this as a strategy document, not a compliance submission."
      />
      <div className="grid md:grid-cols-3 gap-6 mt-8">
        <div className="p-6 rounded-sm" style={{ background: PALETTE.forest, color: PALETTE.bone }}>
          <div className="audit-mono uppercase" style={{ fontSize: 10, letterSpacing: '0.16em', opacity: 0.7 }}>
            Overall Readiness
          </div>
          <div className="audit-display mt-3" style={{ fontSize: 72, lineHeight: 1, fontWeight: 500 }}>
            {overall}
            <span style={{ fontSize: 22, opacity: 0.5 }}>/100</span>
          </div>
          <div className="audit-body mt-2" style={{ fontSize: 16, color: PALETTE.aspen, fontStyle: 'italic' }}>
            {maturityLabel}
          </div>
        </div>
        <div
          className="p-6 rounded-sm md:col-span-2"
          style={{ background: PALETTE.paper, border: `1px solid ${PALETTE.line}` }}
        >
          <div className="flex items-center justify-between mb-4">
            <div
              className="audit-mono uppercase"
              style={{ fontSize: 10, letterSpacing: '0.16em', color: PALETTE.stone }}
            >
              Dimension Scores
            </div>
            <div className="audit-mono" style={{ fontSize: 11, color: PALETTE.stone }}>
              {allRecs.length} recommendations · {quickWinCount} quick wins · {strategicCount} strategic
            </div>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={barData} layout="vertical" margin={{ left: 10, right: 20 }}>
              <XAxis
                type="number"
                domain={[0, 100]}
                tick={{ fill: PALETTE.stone, fontSize: 11, fontFamily: FONT_STACK_MONO }}
                axisLine={{ stroke: PALETTE.line }}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="name"
                tick={{ fill: PALETTE.slate, fontSize: 12, fontFamily: FONT_STACK_BODY }}
                axisLine={false}
                tickLine={false}
                width={140}
              />
              <Bar dataKey="score" radius={[0, 2, 2, 0]}>
                {barData.map((entry, idx) => {
                  const c =
                    entry.score >= 60
                      ? PALETTE.moss
                      : entry.score >= 35
                        ? PALETTE.glacier
                        : entry.score >= 20
                          ? PALETTE.aspen
                          : PALETTE.ember;
                  return <Cell key={idx} fill={c} />;
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="mt-6 p-6 rounded-sm" style={{ background: PALETTE.paper, border: `1px solid ${PALETTE.line}` }}>
        <div
          className="audit-mono uppercase mb-4"
          style={{ fontSize: 10, letterSpacing: '0.16em', color: PALETTE.stone }}
        >
          Maturity Topology
        </div>
        <div style={{ height: 340 }}>
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={radarData} outerRadius="75%">
              <PolarGrid stroke={PALETTE.line} />
              <PolarAngleAxis
                dataKey="axis"
                tick={{ fill: PALETTE.slate, fontSize: 12, fontFamily: FONT_STACK_BODY }}
              />
              <PolarRadiusAxis
                domain={[0, 100]}
                tick={{ fill: PALETTE.stone, fontSize: 10, fontFamily: FONT_STACK_MONO }}
                stroke={PALETTE.line}
              />
              <Radar
                dataKey="score"
                stroke={PALETTE.forest}
                fill={PALETTE.moss}
                fillOpacity={0.35}
                strokeWidth={2}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="mt-10 flex items-center flex-wrap gap-2">
        <div
          className="audit-mono uppercase"
          style={{ fontSize: 10, letterSpacing: '0.16em', color: PALETTE.stone, marginRight: 8 }}
        >
          Prioritized Actions
        </div>
        {[
          { id: 'all', label: 'All' },
          { id: 'quick', label: 'Quick wins' },
          { id: 'strategic', label: 'Strategic' },
          { id: 'energy', label: 'Energy' },
          { id: 'clinical', label: 'Clinical' },
          { id: 'supply', label: 'Supply' },
          { id: 'governance', label: 'Governance' },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setRecFilter(f.id)}
            className="audit-focus-ring px-3 py-1 rounded-sm audit-mono uppercase"
            style={{
              fontSize: 10,
              letterSpacing: '0.12em',
              background: recFilter === f.id ? PALETTE.forest : 'transparent',
              color: recFilter === f.id ? PALETTE.bone : PALETTE.stone,
              border: `1px solid ${recFilter === f.id ? PALETTE.forest : PALETTE.line}`,
              cursor: 'pointer',
            }}
          >
            {f.label}
          </button>
        ))}
      </div>
      <div className="mt-4 grid gap-4">
        {recs.length === 0 && (
          <div
            className="p-5 rounded-sm audit-body"
            style={{ background: PALETTE.paper, color: PALETTE.stone, fontSize: 14 }}
          >
            No recommendations match this filter. Try &quot;All&quot; or a different dimension.
          </div>
        )}
        {recs.map((r, i) => (
          <RecCard key={r.id} rec={r} index={i} />
        ))}
      </div>
      <div
        className="mt-12 p-6 rounded-sm"
        style={{ background: PALETTE.paper, border: `1px solid ${PALETTE.line}` }}
      >
        <div
          className="audit-mono uppercase"
          style={{ fontSize: 10, letterSpacing: '0.16em', color: PALETTE.stone }}
        >
          Colorado-Specific Resources
        </div>
        <div className="grid md:grid-cols-2 gap-4 mt-4">
          <ResourceRow
            title="Colorado Energy Office"
            body="Clean Energy Plan grants, C-PACE financing, Weatherization Assistance."
          />
          <ResourceRow
            title="Xcel Energy"
            body="Renewable*Connect, Windsource, Clean Heat Plan rebates, Beneficial Electrification, EV Supply Infrastructure program."
          />
          <ResourceRow
            title="CDPHE Air Quality Control Commission"
            body="Regulation 28 (building performance), stationary source GHG rules, environmental justice grant funding."
          />
          <ResourceRow
            title="Energize Denver"
            body="Building performance standard for facilities > 25,000 sqft — benchmarking and performance targets."
          />
          <ResourceRow
            title="Rocky Mountain Institute"
            body="Basalt-based. Health sector decarbonization research and practitioner convenings."
          />
          <ResourceRow
            title="Colorado Hospital Association"
            body="Sustainability working group — peer benchmarking and shared-services introductions."
          />
        </div>
      </div>
      <CliniCarbonHandoff />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// CliniCarbon handoff CTA — Version A (Continuation Framing) per
// docs/copy/2026-04-25-vital-signs-launch-copy.md. Trial messaging is paid-only:
// no free-trial promise (per Nick — future-state, not current).
// ─────────────────────────────────────────────────────────────────────────────
function CliniCarbonHandoff() {
  return (
    <div
      className="mt-12 p-8 rounded-sm"
      style={{ background: PALETTE.forest, color: PALETTE.bone }}
    >
      <div
        className="audit-mono uppercase"
        style={{ fontSize: 10, letterSpacing: '0.18em', color: PALETTE.aspen, opacity: 0.9 }}
      >
        Next step · Governance
      </div>
      <h3
        className="audit-display mt-3"
        style={{ fontSize: 32, lineHeight: 1.1, fontWeight: 500, color: PALETTE.bone, maxWidth: 640 }}
      >
        Your audit named the gap. CliniCarbon is how you close it.
      </h3>
      <p
        className="audit-body mt-4"
        style={{ fontSize: 15, lineHeight: 1.6, color: PALETTE.bone, opacity: 0.85, maxWidth: 620 }}
      >
        Vital Signs gave you direction — which dimensions to prioritize and where the leverage sits. It did not give
        you tonnage. CliniCarbon is the curated, Colorado-specific emission-factor library that turns the audit&apos;s
        top recommendations into defensible numbers your board, your CFO, and the HHS Climate Pledge will all accept.
        Anesthetic gas GWPs, inhaler propellants, and Colorado utility-specific grid factors, maintained and cited.
      </p>
      <div className="mt-6 flex flex-wrap gap-3 items-center">
        <Link
          href="/carbon"
          className="audit-focus-ring inline-flex items-center gap-2 px-5 py-3 rounded-sm"
          style={{
            background: PALETTE.aspen,
            color: PALETTE.forest,
            border: 'none',
            textDecoration: 'none',
            fontWeight: 500,
          }}
        >
          <span className="audit-mono uppercase" style={{ fontSize: 11, letterSpacing: '0.14em' }}>
            See CliniCarbon
          </span>
          <ArrowRight size={16} />
        </Link>
        <span
          className="audit-body"
          style={{ fontSize: 12, color: PALETTE.bone, opacity: 0.6, maxWidth: 360 }}
        >
          Built for sustainability officers, not consultants. Annual subscription, no implementation fees.
        </span>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────────────────────

function SectionHeader({ eyebrow, title, sub }: { eyebrow: string; title: string; sub?: string }) {
  return (
    <div>
      <div
        className="audit-mono uppercase"
        style={{ fontSize: 10, letterSpacing: '0.18em', color: PALETTE.aspen }}
      >
        {eyebrow}
      </div>
      <h2
        className="audit-display mt-2"
        style={{ fontSize: 38, lineHeight: 1.05, fontWeight: 500, color: PALETTE.forest, maxWidth: 780 }}
      >
        {title}
      </h2>
      {sub && (
        <p
          className="audit-body mt-3"
          style={{ fontSize: 15, color: PALETTE.stone, maxWidth: 720, lineHeight: 1.55 }}
        >
          {sub}
        </p>
      )}
    </div>
  );
}

function HumanLoopBanner({ children }: { children: ReactNode }) {
  return (
    <div
      className="mt-6 flex gap-3 p-4 rounded-sm"
      style={{ background: 'rgba(212,168,74,0.12)', border: `1px solid ${PALETTE.aspen}` }}
    >
      <Activity size={18} style={{ color: PALETTE.aspen, flexShrink: 0, marginTop: 2 }} />
      <div>
        <div
          className="audit-mono uppercase"
          style={{ fontSize: 10, letterSpacing: '0.14em', color: PALETTE.slate, marginBottom: 4 }}
        >
          Human in the loop
        </div>
        <div className="audit-body" style={{ fontSize: 13, color: PALETTE.slate, lineHeight: 1.5 }}>
          {children}
        </div>
      </div>
    </div>
  );
}

function LiveHints({ hints }: { hints: LiveHint[] }) {
  return (
    <div className="mt-8 grid gap-2">
      {hints.map((h, i) => {
        const color = h.tone === 'warn' ? PALETTE.ember : h.tone === 'good' ? PALETTE.moss : PALETTE.glacier;
        const Icon = h.tone === 'warn' ? AlertTriangle : h.tone === 'good' ? CheckCircle2 : Wind;
        return (
          <div
            key={i}
            className="flex items-start gap-3 p-3 rounded-sm audit-rise"
            style={{ background: PALETTE.paper, border: `1px solid ${color}`, borderLeftWidth: 3 }}
          >
            <Icon size={16} style={{ color, flexShrink: 0, marginTop: 2 }} />
            <div className="audit-body" style={{ fontSize: 13, color: PALETTE.slate }}>
              {h.text}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function RecCard({ rec, index }: { rec: ScoredRecommendation; index: number }) {
  const horizonColor =
    rec.horizon === 'quick-win' ? PALETTE.moss : rec.horizon === 'strategic' ? PALETTE.glacier : PALETTE.aspen;
  const dimLabel = DIMENSIONS.find((d) => d.key === rec.dim)?.label ?? rec.dim;

  return (
    <div className="p-5 rounded-sm" style={{ background: PALETTE.paper, border: `1px solid ${PALETTE.line}` }}>
      <div className="flex items-baseline justify-between flex-wrap gap-2 mb-2">
        <div className="flex items-center gap-3">
          <span
            className="audit-mono"
            style={{ fontSize: 11, color: PALETTE.stone, fontVariantNumeric: 'tabular-nums' }}
          >
            {String(index + 1).padStart(2, '0')}
          </span>
          <span
            className="audit-mono uppercase"
            style={{ fontSize: 10, letterSpacing: '0.14em', color: horizonColor }}
          >
            {rec.horizon === 'quick-win' ? 'Quick win' : rec.horizon === 'strategic' ? 'Strategic' : 'Long horizon'}
          </span>
          <span
            className="audit-mono uppercase"
            style={{ fontSize: 10, letterSpacing: '0.14em', color: PALETTE.stone }}
          >
            · {dimLabel}
          </span>
        </div>
        <div className="flex gap-3">
          <Metric label="Impact" value={rec.impact} />
          <Metric label="Effort" value={rec.effort} />
        </div>
      </div>
      <h3
        className="audit-display mt-1"
        style={{ fontSize: 20, color: PALETTE.forest, fontWeight: 500, lineHeight: 1.2 }}
      >
        {rec.title}
      </h3>
      <p className="audit-body mt-2" style={{ fontSize: 14, color: PALETTE.slate, lineHeight: 1.55 }}>
        {rec.body}
      </p>
      {rec.co_note && (
        <div
          className="mt-3 p-3 rounded-sm"
          style={{ background: PALETTE.paper, borderLeft: `3px solid ${PALETTE.glacier}` }}
        >
          <div
            className="audit-mono uppercase"
            style={{ fontSize: 9, letterSpacing: '0.14em', color: PALETTE.glacier, marginBottom: 3 }}
          >
            Colorado context
          </div>
          <div className="audit-body" style={{ fontSize: 13, color: PALETTE.slate }}>
            {rec.co_note}
          </div>
        </div>
      )}
      {rec.human_loop && (
        <div
          className="mt-2 p-3 rounded-sm"
          style={{ background: 'rgba(212,168,74,0.08)', borderLeft: `3px solid ${PALETTE.aspen}` }}
        >
          <div
            className="audit-mono uppercase"
            style={{ fontSize: 9, letterSpacing: '0.14em', color: PALETTE.aspen, marginBottom: 3 }}
          >
            Human in the loop
          </div>
          <div
            className="audit-body"
            style={{ fontSize: 13, color: PALETTE.slate, fontStyle: 'italic' }}
          >
            {rec.human_loop}
          </div>
        </div>
      )}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="text-right">
      <div
        className="audit-mono uppercase"
        style={{ fontSize: 9, letterSpacing: '0.14em', color: PALETTE.stone }}
      >
        {label}
      </div>
      <div className="flex gap-0.5 mt-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <div
            key={n}
            style={{ width: 6, height: 10, background: n <= value ? PALETTE.forest : PALETTE.line }}
          />
        ))}
      </div>
    </div>
  );
}

function ResourceRow({ title, body }: { title: string; body: string }) {
  return (
    <div>
      <div
        className="audit-display"
        style={{ fontSize: 16, color: PALETTE.forest, fontWeight: 500, lineHeight: 1.2 }}
      >
        {title}
      </div>
      <div className="audit-body mt-1" style={{ fontSize: 13, color: PALETTE.stone, lineHeight: 1.5 }}>
        {body}
      </div>
    </div>
  );
}
