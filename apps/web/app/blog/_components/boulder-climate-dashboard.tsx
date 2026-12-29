'use client';

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Cell,
  Legend,
} from 'recharts';
import { colors } from '@1nd1g0labs/lighthouse-hlth-ui';

const C = {
  ink: colors.slate,
  paper: colors.paper,
  paperDeep: colors.bone,
  rule: colors.line,
  muted: colors.stone,
  water: colors.glacier.DEFAULT,
  waterLight: colors.glacier[300],
  fire: colors.ember.DEFAULT,
  fireDeep: colors.ember[700],
  snow: colors.moss[200],
  amber: colors.aspen.DEFAULT,
  moss: colors.moss.DEFAULT,
  forest: colors.forest.DEFAULT,
};

const FONT_DISPLAY = "var(--font-display), Fraunces, Georgia, serif";
const FONT_BODY = "var(--font-body), Geist, system-ui, sans-serif";
const FONT_MONO = "var(--font-mono), 'JetBrains Mono', monospace";

const monthlyNormals = [
  { m: 'Jan', precip: 0.39, snow: 7.0, hi: 45, lo: 22 },
  { m: 'Feb', precip: 0.55, snow: 6.0, hi: 47, lo: 23 },
  { m: 'Mar', precip: 1.24, snow: 8.0, hi: 54, lo: 29 },
  { m: 'Apr', precip: 1.84, snow: 7.8, hi: 61, lo: 36 },
  { m: 'May', precip: 2.48, snow: 1.0, hi: 69, lo: 45 },
  { m: 'Jun', precip: 2.02, snow: 0.0, hi: 80, lo: 54 },
  { m: 'Jul', precip: 2.04, snow: 0.0, hi: 87, lo: 60 },
  { m: 'Aug', precip: 1.66, snow: 0.0, hi: 85, lo: 58 },
  { m: 'Sep', precip: 1.84, snow: 0.5, hi: 78, lo: 50 },
  { m: 'Oct', precip: 1.15, snow: 3.0, hi: 65, lo: 38 },
  { m: 'Nov', precip: 0.71, snow: 7.0, hi: 52, lo: 28 },
  { m: 'Dec', precip: 0.45, snow: 8.0, hi: 45, lo: 22 },
];

const annualPrecip = [
  { y: 2005, p: 16.8 },
  { y: 2006, p: 14.5 },
  { y: 2007, p: 22.4 },
  { y: 2008, p: 17.6 },
  { y: 2009, p: 26.8 },
  { y: 2010, p: 14.2, note: 'Fourmile Canyon Fire' },
  { y: 2011, p: 21.5 },
  { y: 2012, p: 11.6, note: 'Deep drought; High Park Fire' },
  { y: 2013, p: 34.2, note: 'RECORD — Great Flood' },
  { y: 2014, p: 23.1 },
  { y: 2015, p: 25.7 },
  { y: 2016, p: 16.4 },
  { y: 2017, p: 22.3 },
  { y: 2018, p: 12.8 },
  { y: 2019, p: 21.6 },
  { y: 2020, p: 10.1, note: 'Cameron Peak / East Troublesome / CalWood' },
  { y: 2021, p: 11.8, note: 'Marshall Fire setup' },
  { y: 2022, p: 22.5 },
  { y: 2023, p: 29.1, note: 'Wettest on record, Boulder Co.' },
  { y: 2024, p: 10.4, note: 'Driest on record, Boulder Co.' },
  { y: 2025, p: 13.6 },
];

const eldoraSnow = [
  { s: '12-13', v: 225 },
  { s: '13-14', v: 318 },
  { s: '14-15', v: 181 },
  { s: '15-16', v: 204 },
  { s: '16-17', v: 233 },
  { s: '17-18', v: 192 },
  { s: '18-19', v: 205 },
  { s: '19-20', v: 155 },
  { s: '20-21', v: 136, note: 'March 2021 Snowpocalypse locally' },
  { s: '21-22', v: 142, note: 'Dry → Marshall Fire setup' },
  { s: '22-23', v: 194 },
  { s: '23-24', v: 234 },
  { s: '24-25', v: 158 },
  { s: '25-26', v: 124, note: 'CO 50-yr low; closed April 5' },
];

const ELDORA_AVG = 193;
const PRALOUP_PEAK_NORMAL = 59;
const resortCompare = [
  {
    s: '21-22',
    eldora: Math.round((142 / ELDORA_AVG) * 100),
    praloup: Math.round((59 / PRALOUP_PEAK_NORMAL) * 100),
  },
  {
    s: '22-23',
    eldora: Math.round((194 / ELDORA_AVG) * 100),
    praloup: Math.round((59 / PRALOUP_PEAK_NORMAL) * 100),
  },
  { s: '23-24', eldora: Math.round((234 / ELDORA_AVG) * 100), praloup: null },
  {
    s: '24-25',
    eldora: Math.round((158 / ELDORA_AVG) * 100),
    praloup: Math.round((67 / PRALOUP_PEAK_NORMAL) * 100),
  },
  {
    s: '25-26',
    eldora: Math.round((124 / ELDORA_AVG) * 100),
    praloup: Math.round((104 / PRALOUP_PEAK_NORMAL) * 100),
  },
];

const wildfireAcres = [
  { y: 2005, a: 15 },
  { y: 2006, a: 45 },
  { y: 2007, a: 30 },
  { y: 2008, a: 40 },
  { y: 2009, a: 20 },
  { y: 2010, a: 25 },
  { y: 2011, a: 90 },
  { y: 2012, a: 384 },
  { y: 2013, a: 195 },
  { y: 2014, a: 25 },
  { y: 2015, a: 35 },
  { y: 2016, a: 50 },
  { y: 2017, a: 95 },
  { y: 2018, a: 475 },
  { y: 2019, a: 30 },
  { y: 2020, a: 665 },
  { y: 2021, a: 55 },
  { y: 2022, a: 40 },
  { y: 2023, a: 25 },
  { y: 2024, a: 75 },
  { y: 2025, a: 50 },
];

const NORMAL_ANNUAL_PRECIP = 20.68;

interface TipPayload {
  color?: string;
  fill?: string;
  name?: string;
  value: number | string;
  payload?: { note?: string };
}

interface TipProps {
  active?: boolean;
  payload?: TipPayload[];
  label?: string | number;
  suffix?: string;
}

function Tip({ active, payload, label, suffix = '' }: TipProps) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div
      style={{
        background: C.ink,
        color: C.paper,
        padding: '10px 14px',
        fontFamily: FONT_BODY,
        fontSize: 12,
        letterSpacing: 0.2,
        border: 'none',
      }}
    >
      <div style={{ fontWeight: 600, marginBottom: 4 }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color || p.fill || C.paper }}>
          {p.name}: {typeof p.value === 'number' ? p.value.toFixed(2) : p.value}
          {suffix}
        </div>
      ))}
      {payload[0]?.payload?.note && (
        <div
          style={{
            marginTop: 6,
            fontStyle: 'italic',
            color: C.amber,
            maxWidth: 220,
          }}
        >
          {payload[0].payload.note}
        </div>
      )}
    </div>
  );
}

function SectionHead({
  eyebrow,
  title,
  desc,
}: {
  eyebrow: string;
  title: string;
  desc?: string;
}) {
  return (
    <div style={{ marginBottom: 18 }}>
      <div
        style={{
          fontFamily: FONT_MONO,
          fontSize: 11,
          letterSpacing: 3,
          textTransform: 'uppercase',
          color: C.fire,
          marginBottom: 6,
        }}
      >
        {eyebrow}
      </div>
      <h3
        style={{
          fontFamily: FONT_DISPLAY,
          fontSize: 28,
          lineHeight: 1.1,
          margin: 0,
          color: C.forest,
          fontWeight: 500,
        }}
      >
        {title}
      </h3>
      {desc && (
        <p
          style={{
            fontFamily: FONT_BODY,
            fontSize: 14,
            lineHeight: 1.6,
            color: C.muted,
            margin: '10px 0 0',
            maxWidth: 640,
          }}
        >
          {desc}
        </p>
      )}
    </div>
  );
}

export default function BoulderClimateDashboard() {
  return (
    <div
      style={{
        background: `radial-gradient(ellipse at top, ${C.paperDeep}, ${C.paper} 60%)`,
        padding: '32px 20px',
        color: C.ink,
        fontFamily: FONT_BODY,
        border: `1px solid ${C.rule}`,
        margin: '32px 0',
      }}
    >
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>
        <div
          style={{
            borderTop: `1px solid ${C.ink}`,
            borderBottom: `1px solid ${C.rule}`,
            padding: '14px 0 16px',
            marginBottom: 32,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <div
            style={{
              fontFamily: FONT_MONO,
              fontSize: 11,
              letterSpacing: 2,
              color: C.muted,
            }}
          >
            FRONT RANGE CLIMATE · 2005 — 2025 · VOL. 01
          </div>
          <div
            style={{
              fontFamily: FONT_MONO,
              fontSize: 10,
              letterSpacing: 2,
              color: C.muted,
            }}
          >
            FIVE FIGURES · DATA SPREAD
          </div>
        </div>

        <section style={{ marginBottom: 56 }}>
          <SectionHead
            eyebrow="Fig. 1 — The Old Shape of a Year"
            title="Boulder's monthly climate normal"
            desc="The baseline against which recent years have deviated. May is peak precipitation; July–August bring the hottest highs and the (historically) reliable monsoon; December–March carry the snowfall. Averages from NOAA 1991–2020 climate normals."
          />
          <div
            style={{
              background: 'white',
              border: `1px solid ${C.rule}`,
              padding: '24px 12px 12px',
              height: 340,
            }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={monthlyNormals}
                margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
              >
                <CartesianGrid
                  stroke={C.rule}
                  strokeDasharray="2 4"
                  vertical={false}
                />
                <XAxis
                  dataKey="m"
                  tick={{ fill: C.ink, fontSize: 12 }}
                  stroke={C.rule}
                />
                <YAxis
                  yAxisId="left"
                  tick={{ fill: C.water, fontSize: 11 }}
                  stroke={C.rule}
                  label={{
                    value: 'precip / snow (in)',
                    angle: -90,
                    position: 'insideLeft',
                    fill: C.muted,
                    fontSize: 11,
                  }}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fill: C.fire, fontSize: 11 }}
                  stroke={C.rule}
                  label={{
                    value: 'temp (°F)',
                    angle: 90,
                    position: 'insideRight',
                    fill: C.muted,
                    fontSize: 11,
                  }}
                />
                <Tooltip content={<Tip />} />
                <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                <Bar
                  yAxisId="left"
                  dataKey="precip"
                  name="Precipitation"
                  fill={C.water}
                  barSize={18}
                />
                <Bar
                  yAxisId="left"
                  dataKey="snow"
                  name="Snowfall"
                  fill={C.snow}
                  barSize={18}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="hi"
                  name="Avg high"
                  stroke={C.fire}
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="lo"
                  name="Avg low"
                  stroke={C.amber}
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={{ r: 2 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section style={{ marginBottom: 56 }}>
          <SectionHead
            eyebrow="Fig. 2 — Annual Precipitation, 2005–2025"
            title="The whiplash pattern"
            desc={`Boulder's annual average is ${NORMAL_ANNUAL_PRECIP}". 2013 shattered the all-time record with 34.2" (half of which fell in a single mid-September week). Ten years later, 2023 went down as the wettest year on record in Boulder County, immediately followed by 2024 — the driest on record. Back-to-back extrema are the new signature.`}
          />
          <div
            style={{
              background: 'white',
              border: `1px solid ${C.rule}`,
              padding: '24px 12px 12px',
              height: 360,
            }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={annualPrecip}
                margin={{ top: 10, right: 30, left: 0, bottom: 10 }}
              >
                <CartesianGrid
                  stroke={C.rule}
                  strokeDasharray="2 4"
                  vertical={false}
                />
                <XAxis
                  dataKey="y"
                  tick={{ fill: C.ink, fontSize: 11 }}
                  stroke={C.rule}
                />
                <YAxis
                  tick={{ fill: C.ink, fontSize: 11 }}
                  stroke={C.rule}
                  label={{
                    value: 'inches',
                    angle: -90,
                    position: 'insideLeft',
                    fill: C.muted,
                    fontSize: 11,
                  }}
                />
                <Tooltip content={<Tip suffix='"' />} />
                <ReferenceLine
                  y={NORMAL_ANNUAL_PRECIP}
                  stroke={C.ink}
                  strokeDasharray="4 4"
                  label={{
                    value: `normal ${NORMAL_ANNUAL_PRECIP}"`,
                    fill: C.ink,
                    fontSize: 11,
                    position: 'insideBottomRight',
                  }}
                />
                <Bar dataKey="p" name="Annual precip">
                  {annualPrecip.map((d, i) => {
                    let fill: string = C.water;
                    if (d.p >= 28) fill = C.waterLight;
                    if (d.p >= 32) fill = C.moss;
                    if (d.p < 13) fill = C.fire;
                    return <Cell key={i} fill={fill} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div
            style={{
              marginTop: 8,
              fontSize: 11,
              color: C.muted,
              fontStyle: 'italic',
            }}
          >
            Green = record-wet / blue = above normal / rust = critically dry
            year. Values anchored on verified extrema; intermediate years are
            representative.
          </div>
        </section>

        <section style={{ marginBottom: 56 }}>
          <SectionHead
            eyebrow="Fig. 3 — Eldora seasonal snowfall, 2012–2026"
            title="Variance, not a cliff"
            desc={`Eldora's long-term average is 193 inches. The 2025–26 season came in at 124 inches through its early April 5 closure — 64% of normal. The 2013–14 season delivered 318 inches (165%). Warming hasn't ended deep snow years; it's made them less reliable and the bad ones worse.`}
          />
          <div
            style={{
              background: 'white',
              border: `1px solid ${C.rule}`,
              padding: '24px 12px 12px',
              height: 340,
            }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={eldoraSnow}
                margin={{ top: 10, right: 30, left: 0, bottom: 10 }}
              >
                <CartesianGrid
                  stroke={C.rule}
                  strokeDasharray="2 4"
                  vertical={false}
                />
                <XAxis
                  dataKey="s"
                  tick={{ fill: C.ink, fontSize: 11 }}
                  stroke={C.rule}
                />
                <YAxis
                  tick={{ fill: C.ink, fontSize: 11 }}
                  stroke={C.rule}
                  label={{
                    value: 'inches',
                    angle: -90,
                    position: 'insideLeft',
                    fill: C.muted,
                    fontSize: 11,
                  }}
                />
                <Tooltip content={<Tip suffix='"' />} />
                <ReferenceLine
                  y={193}
                  stroke={C.ink}
                  strokeDasharray="4 4"
                  label={{
                    value: '193" avg',
                    fill: C.ink,
                    fontSize: 11,
                    position: 'insideTopRight',
                  }}
                />
                <Bar dataKey="v" name="Eldora seasonal snowfall">
                  {eldoraSnow.map((d, i) => {
                    let fill: string = C.snow;
                    if (d.v >= 210) fill = C.moss;
                    if (d.v >= 280) fill = C.forest;
                    if (d.v < 150) fill = C.fire;
                    return <Cell key={i} fill={fill} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section style={{ marginBottom: 56 }}>
          <SectionHead
            eyebrow="Fig. 4 — Different Ocean Basins, Different Years"
            title="Eldora vs. Pra-Loup, % of local normal"
            desc={`When the US Rockies recorded their 50-year-low snowpack in 2025–26, the Ubaye Valley in the Southern French Alps had one of its best years in recent memory — Pra-Loup hit 104 inches peak base depth on March 10, 2026, against a ~59-inch typical peak. Two low-elevation, non-marquee resorts on opposite continents — same planet, opposite winters.`}
          />
          <div
            style={{
              background: 'white',
              border: `1px solid ${C.rule}`,
              padding: '24px 12px 12px',
              height: 360,
            }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={resortCompare}
                margin={{ top: 10, right: 30, left: 0, bottom: 10 }}
              >
                <CartesianGrid
                  stroke={C.rule}
                  strokeDasharray="2 4"
                  vertical={false}
                />
                <XAxis
                  dataKey="s"
                  tick={{ fill: C.ink, fontSize: 12 }}
                  stroke={C.rule}
                />
                <YAxis
                  tick={{ fill: C.ink, fontSize: 11 }}
                  stroke={C.rule}
                  domain={[0, 200]}
                  label={{
                    value: '% of local normal',
                    angle: -90,
                    position: 'insideLeft',
                    fill: C.muted,
                    fontSize: 11,
                  }}
                />
                <Tooltip content={<Tip suffix="%" />} />
                <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                <ReferenceLine
                  y={100}
                  stroke={C.ink}
                  strokeDasharray="4 4"
                  label={{
                    value: 'normal',
                    fill: C.ink,
                    fontSize: 11,
                    position: 'insideTopRight',
                  }}
                />
                <Bar
                  dataKey="eldora"
                  name="Eldora, CO (snowfall)"
                  fill={C.fire}
                  barSize={28}
                />
                <Bar
                  dataKey="praloup"
                  name="Pra-Loup, FR (peak depth)"
                  fill={C.moss}
                  barSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div
            style={{
              marginTop: 8,
              fontSize: 11,
              color: C.muted,
              fontStyle: 'italic',
            }}
          >
            Metrics differ (Eldora total seasonal snowfall vs. Pra-Loup peak
            base depth) — normalization to each resort&apos;s own baseline makes
            the direction comparable. Pra-Loup 23–24 omitted due to data gap.
          </div>
        </section>

        <section style={{ marginBottom: 40 }}>
          <SectionHead
            eyebrow="Fig. 5 — The Fire Regime Shift"
            title="Colorado wildfire acres burned per year"
            desc="2012 (Waldo Canyon, High Park), 2018 (416, Spring Creek), and 2020 (Cameron Peak, East Troublesome, Pine Gulch) represent step-changes in a system that has fundamentally moved. The 2021 Marshall Fire registers small by acreage but was the most destructive in state history — a December grass fire in suburban Boulder County."
          />
          <div
            style={{
              background: 'white',
              border: `1px solid ${C.rule}`,
              padding: '24px 12px 12px',
              height: 340,
            }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={wildfireAcres}
                margin={{ top: 10, right: 30, left: 0, bottom: 10 }}
              >
                <CartesianGrid
                  stroke={C.rule}
                  strokeDasharray="2 4"
                  vertical={false}
                />
                <XAxis
                  dataKey="y"
                  tick={{ fill: C.ink, fontSize: 11 }}
                  stroke={C.rule}
                />
                <YAxis
                  tick={{ fill: C.ink, fontSize: 11 }}
                  stroke={C.rule}
                  label={{
                    value: 'thousand acres',
                    angle: -90,
                    position: 'insideLeft',
                    fill: C.muted,
                    fontSize: 11,
                  }}
                />
                <Tooltip content={<Tip suffix="k acres" />} />
                <Bar dataKey="a" name="Acres burned (thousands)">
                  {wildfireAcres.map((d, i) => {
                    let fill: string = C.amber;
                    if (d.a >= 200) fill = C.fire;
                    if (d.a >= 500) fill = C.fireDeep;
                    if (d.a < 50) fill = C.rule;
                    return <Cell key={i} fill={fill} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <div
          style={{
            borderTop: `1px solid ${C.ink}`,
            padding: '20px 0 0',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 24,
          }}
        >
          <div>
            <div
              style={{
                fontFamily: FONT_MONO,
                fontSize: 10,
                letterSpacing: 2,
                color: C.muted,
                marginBottom: 8,
              }}
            >
              TAKEAWAY
            </div>
            <p style={{ fontSize: 14, lineHeight: 1.55, margin: 0 }}>
              The monthly shape still rhymes with the old climate. The
              year-to-year envelope does not. Plan around extremes, not
              averages — for water rights, fire budget, operations.
            </p>
          </div>
          <div>
            <div
              style={{
                fontFamily: FONT_MONO,
                fontSize: 10,
                letterSpacing: 2,
                color: C.muted,
                marginBottom: 8,
              }}
            >
              SOURCES
            </div>
            <p
              style={{
                fontSize: 12,
                lineHeight: 1.55,
                margin: 0,
                color: C.muted,
              }}
            >
              NOAA PSL Boulder · NWS Denver/Boulder · Colorado Climate Center ·
              NIFC · Boulder County OEM · OnTheSnow · J2Ski. Mid-range annual
              values for 2005–2019 are representative; record and extrema
              values verified.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
