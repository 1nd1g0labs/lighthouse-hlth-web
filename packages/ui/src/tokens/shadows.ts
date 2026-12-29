/**
 * Lighthouse Health Design System - Shadow Tokens
 *
 * Version 2.0.0 - Alpine Scientific
 *
 * Design Philosophy: Austere. One card-elevation tier. Hairline borders carry
 * the visual structure that neumorphic shadows used to. Modal/dropdown stacks
 * keep functional elevation; everything else flattens.
 *
 * Tiers (descending visual weight):
 *  - card     — single tier for cards, KPIs, panels, alerts
 *  - dropdown — for popovers, menus
 *  - modal    — for full overlays
 *  - focus    — accessibility ring (aspen)
 */

export const shadows = {
  // ============================================================================
  // NONE
  // ============================================================================
  none: 'none',

  // ============================================================================
  // CARD ELEVATION — single tier
  // ============================================================================
  // The only card shadow. Soft, flat, paper-on-bone. No bidirectional
  // neumorphic inset/highlight stack.
  card: '0 1px 2px 0 rgba(31, 58, 46, 0.04), 0 4px 12px -2px rgba(31, 58, 46, 0.06)',

  // ============================================================================
  // OVERLAY ELEVATION
  // ============================================================================
  dropdown: '0 8px 16px -4px rgba(31, 58, 46, 0.10), 0 2px 4px -2px rgba(31, 58, 46, 0.06)',
  modal:    '0 24px 48px -12px rgba(31, 58, 46, 0.20), 0 8px 16px -8px rgba(31, 58, 46, 0.12)',
  tooltip:  '0 4px 8px -2px rgba(31, 58, 46, 0.10)',
  toast:    '0 8px 16px -4px rgba(31, 58, 46, 0.12)',

  // ============================================================================
  // FOCUS — Aspen ring (Alpine accent)
  // ============================================================================
  focus: {
    primary:        '0 0 0 2px rgba(212, 168, 74, 0.85)',                                 // aspen
    primaryOffset:  '0 0 0 2px #F7F3E8, 0 0 0 4px rgba(212, 168, 74, 0.85)',              // paper offset + aspen
    error:          '0 0 0 2px rgba(196, 99, 61, 0.75)',                                  // ember
    secondary:      '0 0 0 2px rgba(31, 58, 46, 0.5)',                                    // forest
  },
} as const;

export type Shadows = typeof shadows;

/**
 * SHADOW USAGE GUIDE - "Alpine Scientific"
 *
 * CARDS / KPIS / PANELS / ALERTS:
 * - shadows.card — the only card-tier shadow. Pair with hairline border (var(--lh-color-border)).
 *
 * OVERLAYS:
 * - shadows.dropdown — popovers, select menus
 * - shadows.modal    — modals, drawers
 * - shadows.tooltip  — tooltips
 * - shadows.toast    — toasts
 *
 * FOCUS (a11y):
 * - shadows.focus.primary       — default aspen ring
 * - shadows.focus.primaryOffset — on dark / busy backgrounds
 * - shadows.focus.error         — validation errors (ember)
 *
 * REMOVED (clean break from Journal):
 * - soft / softSm / softLg, inset / insetDeep / insetSubtle
 * - cardHover, button*, input / inputFocus
 * - kpiCard, alert, tableHeader, facilityNode
 * - nav, contextPanel
 * - elevation scale (xs, sm, md, lg, xl, 2xl) — collapsed to single `card` tier
 */
