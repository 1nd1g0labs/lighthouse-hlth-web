import type { Meta, StoryObj } from '@storybook/react';
import React from 'react';

/**
 * Alpine Scientific design tokens — visual regression baseline.
 *
 * Documents the palette, type stack, and motif vocabulary so visual diffs
 * during the Journal→Alpine migration have a single canonical reference.
 */

const meta: Meta = {
  title: 'Foundations/Tokens',
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Alpine Scientific palette swatches, type ramp, and motif demos. ' +
          'Use this as the regression baseline when reviewing visual diffs.',
      },
    },
    backgrounds: { default: 'bone' },
  },
};

export default meta;

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

interface Swatch {
  label: string;
  hex: string;
  className: string;
  textOnFill?: 'light' | 'dark';
}

const Section: React.FC<{ title: string; eyebrow?: string; children: React.ReactNode }> = ({
  title,
  eyebrow,
  children,
}) => (
  <section style={{ padding: '48px 56px', borderBottom: '1px solid #D7CFBD' }}>
    {eyebrow && <div className="eyebrow" style={{ marginBottom: 8 }}>{eyebrow}</div>}
    <h2
      style={{
        fontFamily: 'var(--font-display, Fraunces), Georgia, serif',
        fontSize: 30,
        fontWeight: 500,
        letterSpacing: '-0.02em',
        margin: '0 0 32px',
        color: '#2A2E2A',
      }}
    >
      {title}
    </h2>
    {children}
  </section>
);

const SwatchTile: React.FC<{ swatch: Swatch }> = ({ swatch }) => (
  <div
    style={{
      width: 140,
      borderRadius: 8,
      overflow: 'hidden',
      border: '1px solid #D7CFBD',
      background: '#F7F3E8',
    }}
  >
    <div
      className={swatch.className}
      style={{
        height: 80,
        display: 'flex',
        alignItems: 'flex-end',
        padding: 8,
        color: swatch.textOnFill === 'light' ? '#EFE9DC' : '#2A2E2A',
        fontFamily: 'var(--font-mono, JetBrains Mono), monospace',
        fontSize: 10,
      }}
    >
      {swatch.hex}
    </div>
    <div
      style={{
        padding: '8px 10px',
        fontFamily: 'var(--font-body, Inter Tight), sans-serif',
        fontSize: 12,
        color: '#2A2E2A',
      }}
    >
      {swatch.label}
    </div>
  </div>
);

const Ramp: React.FC<{ name: string; family: string; ramp: string[]; lightAt?: number }> = ({
  name,
  family,
  ramp,
  lightAt = 5,
}) => (
  <div style={{ marginBottom: 32 }}>
    <div
      style={{
        fontFamily: 'var(--font-body, Inter Tight), sans-serif',
        fontSize: 14,
        fontWeight: 600,
        color: '#2A2E2A',
        marginBottom: 12,
      }}
    >
      {name}
    </div>
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      {ramp.map((hex, i) => {
        const shade = i === 0 ? 50 : i * 100;
        return (
          <SwatchTile
            key={hex}
            swatch={{
              label: `${family}-${shade}`,
              hex,
              className: '',
              textOnFill: i >= lightAt ? 'light' : 'dark',
            }}
          />
        );
      })}
    </div>
  </div>
);

// ─────────────────────────────────────────────────────────────────────────────
// Stories
// ─────────────────────────────────────────────────────────────────────────────

export const Palette: StoryObj = {
  render: () => (
    <div style={{ background: '#EFE9DC', minHeight: '100vh', fontFamily: 'system-ui' }}>
      <Section eyebrow="Alpine Scientific · v2.0" title="Semantic aliases">
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          {[
            { label: 'primary',   hex: '#1F3A2E', textOnFill: 'light' as const },
            { label: 'secondary', hex: '#4A6B4F', textOnFill: 'light' as const },
            { label: 'accent',    hex: '#D4A84A', textOnFill: 'dark'  as const },
            { label: 'info',      hex: '#5B8FA8', textOnFill: 'light' as const },
            { label: 'critical',  hex: '#C4633D', textOnFill: 'light' as const },
            { label: 'surface',   hex: '#F7F3E8', textOnFill: 'dark'  as const },
            { label: 'canvas',    hex: '#EFE9DC', textOnFill: 'dark'  as const },
            { label: 'border',    hex: '#D7CFBD', textOnFill: 'dark'  as const },
            { label: 'text',      hex: '#2A2E2A', textOnFill: 'light' as const },
          ].map(s => (
            <div
              key={s.label}
              style={{
                width: 200,
                borderRadius: 12,
                border: '1px solid #D7CFBD',
                overflow: 'hidden',
                background: '#F7F3E8',
              }}
            >
              <div
                style={{
                  height: 100,
                  background: s.hex,
                  display: 'flex',
                  alignItems: 'flex-end',
                  padding: 12,
                  color: s.textOnFill === 'light' ? '#EFE9DC' : '#2A2E2A',
                  fontFamily: 'var(--font-mono, monospace)',
                  fontSize: 11,
                }}
              >
                {s.hex}
              </div>
              <div style={{ padding: 12, color: '#2A2E2A', fontSize: 14, fontWeight: 600 }}>
                {s.label}
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section eyebrow="50–900 ramps" title="Alpine palette">
        <Ramp
          name="Forest — primary brand authority"
          family="forest"
          ramp={['#EAEFEC','#CFD9D2','#9FB3A6','#6F8C7A','#456553','#1F3A2E','#1A3127','#142720','#0F1D18','#091310']}
          lightAt={5}
        />
        <Ramp
          name="Moss — secondary, supporting UI"
          family="moss"
          ramp={['#EEF1EE','#D8E0DA','#B2C2B5','#8BA391','#67866D','#4A6B4F','#3D5A41','#314833','#243625','#172418']}
          lightAt={5}
        />
        <Ramp
          name="Aspen — accent / CTA / focus (reserved)"
          family="aspen"
          ramp={['#FCF6E5','#F8EBC2','#F0D685','#E5C162','#DCB453','#D4A84A','#B58E36','#8E6F28','#67501C','#403211']}
          lightAt={7}
        />
        <Ramp
          name="Glacier — data viz blue"
          family="glacier"
          ramp={['#EEF4F7','#D5E2EA','#ADC6D5','#85AAC0','#6E9CB4','#5B8FA8','#477489','#365A6B','#26414D','#172830']}
          lightAt={5}
        />
        <Ramp
          name="Ember — critical"
          family="ember"
          ramp={['#F8ECE5','#EFD3C2','#E0A88E','#D17D5A','#CB6E47','#C4633D','#A2502E','#7E3D22','#5A2B17','#36190C']}
          lightAt={5}
        />
      </Section>

      <Section title="Neutrals">
        <div style={{ display: 'flex', gap: 12 }}>
          {[
            { label: 'bone',  hex: '#EFE9DC', desc: 'Page canvas (full-bleed only)' },
            { label: 'paper', hex: '#F7F3E8', desc: 'Card / section surface (dominant)' },
            { label: 'slate', hex: '#2A2E2A', desc: 'Text primary' },
            { label: 'stone', hex: '#6B6F66', desc: 'Text secondary' },
            { label: 'line',  hex: '#D7CFBD', desc: 'Hairline borders' },
          ].map(n => (
            <div key={n.label} style={{ width: 200, border: '1px solid #D7CFBD', borderRadius: 8 }}>
              <div style={{ height: 64, background: n.hex }} />
              <div style={{ padding: 12, fontSize: 13, color: '#2A2E2A' }}>
                <div style={{ fontWeight: 600 }}>{n.label}</div>
                <div style={{ color: '#6B6F66', fontSize: 11 }}>{n.hex}</div>
                <div style={{ marginTop: 4, fontSize: 11 }}>{n.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </Section>
    </div>
  ),
};

export const Typography: StoryObj = {
  render: () => (
    <div style={{ background: '#EFE9DC', minHeight: '100vh' }}>
      <Section eyebrow="Marketing scale" title="Display & headings (Fraunces)">
        <h1 style={{ fontFamily: 'var(--font-display, Fraunces)', fontSize: 64, fontWeight: 500, lineHeight: 1.05, letterSpacing: '-0.035em', color: '#2A2E2A', margin: 0 }}>
          Display hero — 64px
        </h1>
        <h1 style={{ fontFamily: 'var(--font-display, Fraunces)', fontSize: 48, fontWeight: 500, lineHeight: 1.1, letterSpacing: '-0.03em', color: '#2A2E2A', margin: '24px 0 0' }}>
          h1 — 48px Fraunces 500
        </h1>
        <h2 style={{ fontFamily: 'var(--font-display, Fraunces)', fontSize: 38, fontWeight: 500, lineHeight: 1.2, letterSpacing: '-0.025em', color: '#2A2E2A', margin: '24px 0 0' }}>
          h2 — 38px Fraunces 500
        </h2>
        <h3 style={{ fontFamily: 'var(--font-display, Fraunces)', fontSize: 30, fontWeight: 500, lineHeight: 1.25, letterSpacing: '-0.02em', color: '#2A2E2A', margin: '24px 0 0' }}>
          h3 — 30px Fraunces 500
        </h3>
      </Section>

      <Section eyebrow="Body" title="Geist sans">
        <h4 style={{ fontFamily: 'var(--font-body, Inter Tight)', fontSize: 24, fontWeight: 600, color: '#2A2E2A', margin: 0 }}>
          h4 — 24px Geist 600
        </h4>
        <p style={{ fontFamily: 'var(--font-body, Inter Tight)', fontSize: 18, color: '#2A2E2A', margin: '16px 0 0', maxWidth: 640, lineHeight: 1.55 }}>
          Body lg — 18px Geist 400. The decarb audit is paid for by what it finds. We bill flat-fee, deliver in 21 days, and source every emission factor against the EPA registry.
        </p>
        <p style={{ fontFamily: 'var(--font-body, Inter Tight)', fontSize: 16, color: '#2A2E2A', margin: '16px 0 0', maxWidth: 640, lineHeight: 1.6 }}>
          Body — 16px Geist 400. This is the standard paragraph size. Long-form copy on lighthousehlth.com flows here.
        </p>
      </Section>

      <Section eyebrow="Mono" title="JetBrains Mono — metrics, eyebrows, citations">
        <div className="eyebrow">Operating Carbon · 2026 Q2</div>
        <div style={{ fontFamily: 'var(--font-mono, monospace)', fontSize: 36, fontWeight: 500, color: '#2A2E2A', marginTop: 16 }}>
          1,413 <span style={{ fontFamily: 'var(--font-body, Inter Tight)', fontSize: 14, color: '#6B6F66' }}>factors</span>
        </div>
        <div style={{ fontFamily: 'var(--font-mono, monospace)', fontSize: 11, color: '#6B6F66', marginTop: 16 }}>
          2026-04-25T14:32:08Z
        </div>
      </Section>
    </div>
  ),
};

export const Motifs: StoryObj = {
  render: () => (
    <div className="bg-topo" style={{ minHeight: '100vh', padding: 56 }}>
      <Section eyebrow="Motif library" title="Patterns">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 24 }}>
          {/* Eyebrow */}
          <div className="lh-card">
            <div className="eyebrow">Mono eyebrow</div>
            <div style={{ marginTop: 8, fontFamily: 'var(--font-body)', fontSize: 14, color: '#6B6F66' }}>
              <code>.eyebrow</code> · 11px Mono · 0.16em tracking
            </div>
          </div>

          {/* Hairline */}
          <div className="lh-card">
            <div style={{ fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600 }}>Hairline border</div>
            <div className="border-hairline" style={{ marginTop: 16, padding: 16, borderRadius: 8 }}>
              1px solid var(--lh-color-border)
            </div>
          </div>

          {/* Rise-in */}
          <div className="lh-card animate-rise-in">
            <div style={{ fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600 }}>Rise-in entrance</div>
            <div style={{ marginTop: 8, fontSize: 12, color: '#6B6F66' }}>
              <code>animate-rise-in</code> · 480ms cubic-bezier(0.2, 0.8, 0.2, 1)
            </div>
          </div>

          {/* Focus ring */}
          <div className="lh-card">
            <div style={{ fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600 }}>Aspen focus ring</div>
            <button
              className="lh-btn lh-btn-secondary"
              style={{ marginTop: 16 }}
              onFocus={e => (e.currentTarget as HTMLButtonElement).blur()}
            >
              Tab to focus
            </button>
          </div>
        </div>

        {/* Beam mark */}
        <div style={{ marginTop: 32 }}>
          <div className="eyebrow" style={{ marginBottom: 16 }}>Beam mark — aspen on forest</div>
          <div
            style={{
              width: 96,
              height: 96,
              background: '#1F3A2E',
              borderRadius: 16,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg width="64" height="64" viewBox="0 0 32 32" fill="none" stroke="#D4A84A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M 4 28 Q 6 22 13 13 L 19 13 Q 26 22 28 28 Z" />
              <path d="M 16 3 L 16 13" />
              <path d="M 10 7 L 22 7" />
            </svg>
          </div>
        </div>
      </Section>
    </div>
  ),
};
