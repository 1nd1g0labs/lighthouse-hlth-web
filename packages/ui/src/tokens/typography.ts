/**
 * Lighthouse Health Design System - Typography Tokens
 *
 * Version 2.0.0 - Alpine Scientific
 *
 * Type stack:
 * - Fraunces (serif):   display — h1, h2, h3 only. Never body.
 * - Geist (sans):       body — h4–h6, paragraphs, UI labels, buttons.
 * - JetBrains Mono:     metrics, timestamps, citations, eyebrow labels.
 *
 * h1 retunes to 48px (down from Inter-driven 54px). Fraunces carries weight
 * differently than Inter — letter-spacing softens to -0.03em (less aggressive
 * than Inter's -0.045em). h1 lands as a single 48px style; the optional
 * `displayHero` style at 64px stays available for landing-page hero use only.
 */

const FONT_DISPLAY = 'var(--font-display), Fraunces, Newsreader, Georgia, "Times New Roman", serif';
const FONT_BODY    = 'var(--font-body), Geist, "Inter Tight", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
const FONT_MONO    = 'var(--font-mono), "JetBrains Mono", "Fira Code", Consolas, Monaco, monospace';

export const typography = {
  // ============================================================================
  // FONT FAMILIES
  // ============================================================================
  fonts: {
    display: FONT_DISPLAY,
    body:    FONT_BODY,
    sans:    FONT_BODY,   // back-compat alias
    mono:    FONT_MONO,
  },

  // ============================================================================
  // FONT SIZES — Marketing scale (Fraunces-tuned)
  // ============================================================================
  fontSize: {
    h1:     '48px',  // Fraunces hero — retuned from 54px
    h2:     '38px',
    h3:     '30px',
    h4:     '24px',
    h5:     '20px',
    h6:     '18px',

    bodyXl: '20px',
    bodyLg: '18px',
    body:   '16px',
    bodySm: '14px',

    // Standard sizes (back-compat)
    xs:    '0.75rem',
    sm:    '0.875rem',
    base:  '1rem',
    lg:    '1.125rem',
    xl:    '1.25rem',
    '2xl': '1.5rem',
    '3xl': '1.875rem',
    '4xl': '2.25rem',
    '5xl': '3rem',
    '6xl': '3.75rem',
    '7xl': '4.5rem',
  },

  // ============================================================================
  // APP SCALE — Dense, dashboard-optimized
  // ============================================================================
  appFontSize: {
    h1: '32px',
    h2: '24px',
    h3: '20px',
    h4: '18px',
    h5: '16px',
    h6: '14px',

    bodyLg: '15px',
    body:   '14px',
    bodySm: '13px',
    bodyXs: '12px',

    metric:    '28px',
    metricLg:  '36px',
    metricSm:  '20px',
    table:     '13px',
    badge:     '11px',
    caption:   '11px',
  },

  // ============================================================================
  // FONT WEIGHTS
  // ============================================================================
  fontWeight: {
    light:     300,
    normal:    400,
    medium:    500,
    semibold:  600,
    bold:      700,
  },

  // ============================================================================
  // LINE HEIGHTS
  // ============================================================================
  lineHeight: {
    h1:     '1.1em',   // tighter for Fraunces 48px
    h2:     '1.2em',
    h3:     '1.25em',
    h4:     '1.3em',
    h5:     '1.35em',
    h6:     '1.4em',
    bodyXl: '1.5em',
    bodyLg: '1.55em',
    body:   '1.6em',
    bodySm: '1.65em',

    none:    1,
    tight:   1.25,
    snug:    1.375,
    normal:  1.5,
    relaxed: 1.625,
    loose:   2,
  },

  appLineHeight: {
    h1:     '1.2',
    h2:     '1.25',
    h3:     '1.3',
    h4:     '1.35',
    h5:     '1.4',
    h6:     '1.4',
    body:   '1.5',
    bodySm: '1.5',
    bodyXs: '1.4',
    metric: '1.1',
    table:  '1.4',
    badge:  '1.2',
  },

  // ============================================================================
  // LETTER SPACING — Fraunces softens these vs Inter
  // ============================================================================
  letterSpacing: {
    h1:   '-0.03em',  // Fraunces tune (was -0.045em on Inter)
    h2:   '-0.025em',
    h3:   '-0.02em',
    h4:   '-0.015em',
    h5:   '-0.01em',
    h6:   '-0.005em',
    body: '0em',

    tighter: '-0.05em',
    tight:   '-0.025em',
    normal:  '0',
    wide:    '0.025em',
    wider:   '0.05em',
    widest:  '0.1em',

    // Mono eyebrow tracking
    eyebrow: '0.16em',
  },

  appLetterSpacing: {
    heading: '-0.02em',
    body:    '0em',
    metric:  '-0.03em',
    label:   '0.02em',
    badge:   '0.03em',
  },

  // ============================================================================
  // TEXT STYLES — Pre-composed
  // ============================================================================
  textStyles: {
    heading: {
      h1: {
        fontSize: '48px',
        fontWeight: 500,
        lineHeight: '1.1em',
        letterSpacing: '-0.03em',
        fontFamily: FONT_DISPLAY,
      },
      h2: {
        fontSize: '38px',
        fontWeight: 500,
        lineHeight: '1.2em',
        letterSpacing: '-0.025em',
        fontFamily: FONT_DISPLAY,
      },
      h3: {
        fontSize: '30px',
        fontWeight: 500,
        lineHeight: '1.25em',
        letterSpacing: '-0.02em',
        fontFamily: FONT_DISPLAY,
      },
      h4: {
        fontSize: '24px',
        fontWeight: 600,
        lineHeight: '1.3em',
        letterSpacing: '-0.015em',
        fontFamily: FONT_BODY,
      },
      h5: {
        fontSize: '20px',
        fontWeight: 600,
        lineHeight: '1.35em',
        letterSpacing: '-0.01em',
        fontFamily: FONT_BODY,
      },
      h6: {
        fontSize: '18px',
        fontWeight: 600,
        lineHeight: '1.4em',
        letterSpacing: '-0.005em',
        fontFamily: FONT_BODY,
      },
      // Optional landing-page hero override
      displayHero: {
        fontSize: '64px',
        fontWeight: 500,
        lineHeight: '1.05em',
        letterSpacing: '-0.035em',
        fontFamily: FONT_DISPLAY,
      },
    },

    body: {
      xl:   { fontSize: '20px', fontWeight: 400, lineHeight: '1.5em',  letterSpacing: '0em', fontFamily: FONT_BODY },
      lg:   { fontSize: '18px', fontWeight: 400, lineHeight: '1.55em', letterSpacing: '0em', fontFamily: FONT_BODY },
      base: { fontSize: '16px', fontWeight: 400, lineHeight: '1.6em',  letterSpacing: '0em', fontFamily: FONT_BODY },
      sm:   { fontSize: '14px', fontWeight: 400, lineHeight: '1.65em', letterSpacing: '0em', fontFamily: FONT_BODY },
      xs:   { fontSize: '12px', fontWeight: 400, lineHeight: '1.5em',                       fontFamily: FONT_BODY },
    },

    // ========================================
    // APP STYLES (app.lighthousehlth.com)
    // ========================================
    app: {
      pageTitle:     { fontSize: '32px', fontWeight: 600, lineHeight: '1.2',  letterSpacing: '-0.02em',  fontFamily: FONT_BODY },
      panelHeader:   { fontSize: '24px', fontWeight: 600, lineHeight: '1.25', letterSpacing: '-0.02em',  fontFamily: FONT_BODY },
      cardTitle:     { fontSize: '20px', fontWeight: 600, lineHeight: '1.3',  letterSpacing: '-0.015em', fontFamily: FONT_BODY },
      sectionHeader: { fontSize: '18px', fontWeight: 600, lineHeight: '1.35', letterSpacing: '-0.01em',  fontFamily: FONT_BODY },
      widgetTitle:   { fontSize: '16px', fontWeight: 600, lineHeight: '1.4',  letterSpacing: '0em',      fontFamily: FONT_BODY },
      smallHeader:   { fontSize: '14px', fontWeight: 600, lineHeight: '1.4',  letterSpacing: '0em',      fontFamily: FONT_BODY },

      bodyLg: { fontSize: '15px', fontWeight: 400, lineHeight: '1.5', letterSpacing: '0em', fontFamily: FONT_BODY },
      body:   { fontSize: '14px', fontWeight: 400, lineHeight: '1.5', letterSpacing: '0em', fontFamily: FONT_BODY },
      bodySm: { fontSize: '13px', fontWeight: 400, lineHeight: '1.5', letterSpacing: '0em', fontFamily: FONT_BODY },
      bodyXs: { fontSize: '12px', fontWeight: 400, lineHeight: '1.4', letterSpacing: '0em', fontFamily: FONT_BODY },

      metricHero: { fontSize: '36px', fontWeight: 500, lineHeight: '1.1', letterSpacing: '-0.02em', fontFamily: FONT_MONO },
      metric:     { fontSize: '28px', fontWeight: 500, lineHeight: '1.1', letterSpacing: '-0.01em', fontFamily: FONT_MONO },
      metricSm:   { fontSize: '20px', fontWeight: 500, lineHeight: '1.2', letterSpacing: '0em',     fontFamily: FONT_MONO },
      metricUnit: { fontSize: '14px', fontWeight: 500, lineHeight: '1.2', letterSpacing: '0.01em',  fontFamily: FONT_BODY },

      tableHeader: { fontSize: '12px', fontWeight: 600, lineHeight: '1.4', letterSpacing: '0.02em', textTransform: 'uppercase' as const, fontFamily: FONT_BODY },
      tableCell:   { fontSize: '13px', fontWeight: 400, lineHeight: '1.4', letterSpacing: '0em',                                          fontFamily: FONT_BODY },

      label:       { fontSize: '12px', fontWeight: 500, lineHeight: '1.4', letterSpacing: '0.02em', fontFamily: FONT_BODY },
      labelSm:     { fontSize: '11px', fontWeight: 500, lineHeight: '1.3', letterSpacing: '0.03em', fontFamily: FONT_BODY },
      badge:       { fontSize: '11px', fontWeight: 600, lineHeight: '1.2', letterSpacing: '0.03em', fontFamily: FONT_BODY },

      caption:     { fontSize: '11px', fontWeight: 400, lineHeight: '1.4', letterSpacing: '0.01em', fontFamily: FONT_BODY },
      timestamp:   { fontSize: '11px', fontWeight: 400, lineHeight: '1.3', letterSpacing: '0em',    fontFamily: FONT_MONO },

      // Mono-uppercase eyebrow — Alpine motif
      eyebrow:     { fontSize: '11px', fontWeight: 500, lineHeight: '1.2', letterSpacing: '0.16em', textTransform: 'uppercase' as const, fontFamily: FONT_MONO },
    },

    // Back-compat label/code/display blocks
    label: {
      lg:   { fontSize: '14px', fontWeight: 600, lineHeight: '1.5em', letterSpacing: '0.025em', textTransform: 'uppercase' as const, fontFamily: FONT_BODY },
      base: { fontSize: '14px', fontWeight: 500, lineHeight: '1.5em',                                                                fontFamily: FONT_BODY },
      sm:   { fontSize: '12px', fontWeight: 500, lineHeight: '1.5em',                                                                fontFamily: FONT_BODY },
    },
    code: {
      inline: { fontSize: '0.875em', fontWeight: 400, lineHeight: 1,       fontFamily: FONT_MONO },
      block:  { fontSize: '14px',    fontWeight: 400, lineHeight: '1.625em', fontFamily: FONT_MONO },
    },
    display: {
      '2xl': { fontSize: '64px', fontWeight: 500, lineHeight: 1.05, letterSpacing: '-0.035em', fontFamily: FONT_DISPLAY },
      xl:    { fontSize: '56px', fontWeight: 500, lineHeight: 1.08, letterSpacing: '-0.03em',  fontFamily: FONT_DISPLAY },
      lg:    { fontSize: '48px', fontWeight: 500, lineHeight: 1.1,  letterSpacing: '-0.03em',  fontFamily: FONT_DISPLAY },
      md:    { fontSize: '36px', fontWeight: 500, lineHeight: 1.2,  letterSpacing: '-0.025em', fontFamily: FONT_DISPLAY },
      sm:    { fontSize: '30px', fontWeight: 500, lineHeight: 1.25, letterSpacing: '-0.02em',  fontFamily: FONT_DISPLAY },
    },
  },
} as const;

export type Typography = typeof typography;

/**
 * TYPOGRAPHY USAGE GUIDE - "Alpine Scientific"
 *
 * MARKETING SITE (lighthousehlth.com):
 * - Hero: text-h1 (48px Fraunces, weight 500, -0.03em tracking)
 * - Section titles: text-h2 (38px Fraunces)
 * - Subsections: text-h3 (30px Fraunces)
 * - Sub-headings (h4–h6): Geist semibold, no Fraunces
 * - Body: text-body (16px Geist) with 1.6em leading
 *
 * APP (app.lighthousehlth.com):
 * - Page title: app-page-title (32px Geist)
 * - KPI metrics: app-metric (28px JetBrains Mono)
 * - Eyebrow labels: 11px JetBrains Mono uppercase, 0.16em tracking
 *
 * RULES:
 * - Fraunces only on h1–h3. Never on body, never on UI controls.
 * - Mono on metrics, timestamps, citations, eyebrow labels.
 * - Geist on everything else.
 */
