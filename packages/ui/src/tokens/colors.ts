/**
 * Lighthouse Health Design System - Color Tokens
 *
 * Version 2.0.0 - Alpine Scientific
 *
 * Brand Direction: RMI-meets-clinical-audit. Forest authority, aspen restraint,
 * hairline rigor. Replaces the Luminous Climate Clinical (Journal) palette.
 *
 * Usage rules:
 * - Aspen is reserved for CTA, focus, and key callouts. Do not water it down.
 * - Forest is the only acceptable dark surface — no navy, no slate-900.
 * - Bone is the page canvas (full-bleed only); paper is the dominant card surface.
 * - Pure white is reserved for elevated overlays (modals, popovers).
 *
 * Semantic aliases below are the consumer-facing names. CSS var names
 * (--lh-color-primary, --lh-color-canvas, --lh-color-surface, etc.) remain
 * stable across the Journal→Alpine swap; only their values changed.
 */

export const colors = {
  // ============================================================================
  // ALPINE PRIMITIVES — Ramped families
  // ============================================================================

  // FOREST — Primary brand authority. Headers, dark surfaces, primary actions.
  forest: {
    50:  '#EAEFEC',
    100: '#CFD9D2',
    200: '#9FB3A6',
    300: '#6F8C7A',
    400: '#456553',
    500: '#1F3A2E',  // MAIN
    600: '#1A3127',
    700: '#142720',
    800: '#0F1D18',
    900: '#091310',
    DEFAULT: '#1F3A2E',
  },

  // MOSS — Secondary support, nav inactive, supporting UI.
  moss: {
    50:  '#EEF1EE',
    100: '#D8E0DA',
    200: '#B2C2B5',
    300: '#8BA391',
    400: '#67866D',
    500: '#4A6B4F',  // MAIN
    600: '#3D5A41',
    700: '#314833',
    800: '#243625',
    900: '#172418',
    DEFAULT: '#4A6B4F',
  },

  // ASPEN — Accent / CTA / focus only. Do not water down.
  aspen: {
    50:  '#FCF6E5',
    100: '#F8EBC2',
    200: '#F0D685',
    300: '#E5C162',
    400: '#DCB453',
    500: '#D4A84A',  // MAIN
    600: '#B58E36',
    700: '#8E6F28',
    800: '#67501C',
    900: '#403211',
    DEFAULT: '#D4A84A',
  },

  // GLACIER — Data-viz blue, "Colorado context" callouts.
  glacier: {
    50:  '#EEF4F7',
    100: '#D5E2EA',
    200: '#ADC6D5',
    300: '#85AAC0',
    400: '#6E9CB4',
    500: '#5B8FA8',  // MAIN
    600: '#477489',
    700: '#365A6B',
    800: '#26414D',
    900: '#172830',
    DEFAULT: '#5B8FA8',
  },

  // EMBER — Critical / high-impact warnings.
  ember: {
    50:  '#F8ECE5',
    100: '#EFD3C2',
    200: '#E0A88E',
    300: '#D17D5A',
    400: '#CB6E47',
    500: '#C4633D',  // MAIN
    600: '#A2502E',
    700: '#7E3D22',
    800: '#5A2B17',
    900: '#36190C',
    DEFAULT: '#C4633D',
  },

  // ============================================================================
  // NEUTRALS & SURFACES — Flat (not ramped)
  // ============================================================================
  bone:  '#EFE9DC',  // Full-bleed page canvas only
  paper: '#F7F3E8',  // Dominant card / section surface
  slate: '#2A2E2A',  // Text primary
  stone: '#6B6F66',  // Text secondary
  line:  '#D7CFBD',  // Hairline borders

  // ============================================================================
  // SEMANTIC ALIASES — Consumer-facing API
  // ============================================================================
  // Tailwind utility names like `bg-primary`, `text-accent`, `border-line`
  // resolve through these. Var names stay stable; values changed.
  primary: {
    50:  '#EAEFEC',
    100: '#CFD9D2',
    200: '#9FB3A6',
    300: '#6F8C7A',
    400: '#456553',
    500: '#1F3A2E',
    600: '#1A3127',
    700: '#142720',
    800: '#0F1D18',
    900: '#091310',
    DEFAULT: '#1F3A2E',
  },

  accent: {
    50:  '#FCF6E5',
    100: '#F8EBC2',
    200: '#F0D685',
    300: '#E5C162',
    400: '#DCB453',
    500: '#D4A84A',
    600: '#B58E36',
    700: '#8E6F28',
    800: '#67501C',
    900: '#403211',
    DEFAULT: '#D4A84A',
  },

  // Surface system: paper-dominant per Alpine direction.
  // bg-surface (cards/sections) -> paper
  // bg-canvas  (page bg)         -> bone
  // bg-elevated (modals only)    -> #FFFFFF
  surface: {
    DEFAULT:  '#F7F3E8',  // paper
    elevated: '#FFFFFF',  // modals/popovers only
    sunken:   '#EFE9DC',  // bone — full-bleed sections
  },
  canvas: {
    DEFAULT: '#EFE9DC',   // bone — page background
    light:   '#EFE9DC',
  },

  border: {
    DEFAULT: '#D7CFBD',   // line — hairline default
    subtle:  '#D7CFBD',
    muted:   '#C2B8A4',
    strong:  '#6B6F66',   // stone for emphatic borders
  },

  text: {
    DEFAULT:   '#2A2E2A', // slate
    main:      '#2A2E2A',
    secondary: '#6B6F66', // stone
    muted:     '#8A8E83',
    disabled:  '#B5B8AD',
    inverse:   '#EFE9DC', // bone on forest
  },

  // ============================================================================
  // CRITICAL — Ember alias for error states
  // ============================================================================
  critical: {
    50:  '#F8ECE5',
    100: '#EFD3C2',
    200: '#E0A88E',
    300: '#D17D5A',
    400: '#CB6E47',
    500: '#C4633D',
    600: '#A2502E',
    700: '#7E3D22',
    800: '#5A2B17',
    900: '#36190C',
    DEFAULT: '#C4633D',
  },

  // ============================================================================
  // NEUTRAL SCALE — Bone-warm grayscale (back-compat for app surfaces)
  // ============================================================================
  neutral: {
    0:   '#FFFFFF',
    50:  '#F7F3E8',  // paper
    100: '#EFE9DC',  // bone
    200: '#D7CFBD',  // line
    300: '#B5B8AD',
    400: '#8A8E83',
    500: '#6B6F66',  // stone
    600: '#525650',
    700: '#3D413C',
    800: '#2A2E2A',  // slate
    900: '#1A1D1A',
    950: '#0E100E',
  },

  // ============================================================================
  // SEMANTIC FEEDBACK — Status colors mapped to Alpine ramp
  // ============================================================================
  semantic: {
    success: {
      light:    '#D8E0DA',
      main:     '#4A6B4F',  // moss
      dark:     '#314833',
      contrast: '#EFE9DC',
    },
    warning: {
      light:    '#F8EBC2',
      main:     '#D4A84A',  // aspen — note: aspen is reserved; use sparingly
      dark:     '#8E6F28',
      contrast: '#1F3A2E',
    },
    error: {
      light:    '#EFD3C2',
      main:     '#C4633D',  // ember
      dark:     '#7E3D22',
      contrast: '#EFE9DC',
    },
    info: {
      light:    '#D5E2EA',
      main:     '#5B8FA8',  // glacier
      dark:     '#365A6B',
      contrast: '#EFE9DC',
    },
  },

  // ============================================================================
  // GHG EMISSION CATEGORIES — Retuned to Alpine palette
  // ============================================================================
  // Per Nick's direction (2026-04-25): scope colors mapped onto the Alpine ramp
  // for cohesion. Forest = energy/grid (Scope 2), moss = direct combustion
  // (Scope 1), aspen = supply chain (Scope 3), glacier = waste, ember = critical.
  // Note: this changes chart memory from prior Journal palette. The /audit page
  // (apps/web/app/audit/_components/decarb-audit.tsx) and any GHGCategoryBadge
  // consumers will recolor.
  ghg: {
    // Scope 1: Direct emissions (combustion, fugitive) — moss
    scope1: {
      DEFAULT: '#4A6B4F',
      light:   '#B2C2B5',
      dark:    '#314833',
      bg:      '#EEF1EE',
      border:  '#8BA391',
    },
    // Scope 2: Energy emissions (grid electricity) — forest
    scope2: {
      DEFAULT: '#1F3A2E',
      light:   '#9FB3A6',
      dark:    '#142720',
      bg:      '#EAEFEC',
      border:  '#6F8C7A',
    },
    // Scope 3: Supply chain — aspen (used here as category encoding, not CTA)
    scope3: {
      DEFAULT: '#D4A84A',
      light:   '#F0D685',
      dark:    '#8E6F28',
      bg:      '#FCF6E5',
      border:  '#E5C162',
    },
    // Waste (subset of Scope 3, Cat 5) — glacier
    waste: {
      DEFAULT: '#5B8FA8',
      light:   '#ADC6D5',
      dark:    '#365A6B',
      bg:      '#EEF4F7',
      border:  '#85AAC0',
    },
  },

  // ============================================================================
  // DATA VISUALIZATION
  // ============================================================================
  dataViz: {
    emissions: {
      high:    '#C4633D',  // ember
      medium:  '#D4A84A',  // aspen
      low:     '#4A6B4F',  // moss
      neutral: '#6B6F66',  // stone
    },
    sustainability: {
      excellent: '#1F3A2E',  // forest
      good:      '#4A6B4F',  // moss
      fair:      '#D4A84A',  // aspen
      poor:      '#C4633D',  // ember
    },
    chart: [
      '#1F3A2E',  // forest (primary series)
      '#4A6B4F',  // moss (secondary)
      '#D4A84A',  // aspen (highlight — sparingly)
      '#5B8FA8',  // glacier
      '#C4633D',  // ember
      '#8BA391',  // moss-300
      '#6F8C7A',  // forest-300
      '#85AAC0',  // glacier-300
    ],
  },
} as const;

export type Colors = typeof colors;

/**
 * DESIGN TOKENS - v2.0.0 "Alpine Scientific"
 *
 * BRAND PALETTE:
 * - Forest #1F3A2E: primary brand authority, dark surfaces, headers
 * - Moss #4A6B4F: secondary, supporting UI
 * - Aspen #D4A84A: CTA / focus / key callout (reserved — do not water down)
 * - Glacier #5B8FA8: data-viz blue, Colorado context
 * - Ember #C4633D: critical / high-impact warnings
 *
 * NEUTRALS:
 * - Bone #EFE9DC: page canvas (full-bleed only)
 * - Paper #F7F3E8: dominant card / section surface
 * - Slate #2A2E2A: text primary
 * - Stone #6B6F66: text secondary
 * - Line #D7CFBD: hairline borders
 *
 * GHG PROTOCOL CATEGORIES (retuned to Alpine):
 * - Scope 1 (Direct combustion): moss #4A6B4F
 * - Scope 2 (Grid energy):       forest #1F3A2E
 * - Scope 3 (Supply chain):      aspen #D4A84A
 * - Waste:                       glacier #5B8FA8
 */
