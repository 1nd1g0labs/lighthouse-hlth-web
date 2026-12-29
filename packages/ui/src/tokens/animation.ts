/**
 * Lighthouse Health Design System - Animation Tokens
 *
 * Version 2.0.0 - Alpine Scientific
 *
 * Design Philosophy:
 * - Smooth, professional transitions
 * - Purposeful motion supporting user understanding
 * - Accessibility-conscious (respects prefers-reduced-motion)
 *
 * Alpine-distinct: `easing.alpine` is the snappier-but-overshooting curve
 * used by `riseIn`. Existing `easeOut` retained for components that rely on
 * the more functional curve.
 */

export const animation = {
  // Duration
  duration: {
    instant: '0ms',
    fast:    '150ms',
    normal:  '250ms',
    slow:    '350ms',
    slower:  '500ms',
    rise:    '480ms',  // Alpine signature
  },

  // Easing curves
  easing: {
    linear:    'linear',
    ease:      'ease',
    easeIn:    'cubic-bezier(0.4, 0, 1, 1)',
    easeOut:   'cubic-bezier(0, 0, 0.2, 1)',
    easeInOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
    spring:    'cubic-bezier(0.68, -0.55, 0.265, 1.55)',
    alpine:    'cubic-bezier(0.2, 0.8, 0.2, 1)',  // Alpine signature
  },

  // Common transitions
  transition: {
    fast:      '150ms cubic-bezier(0.4, 0, 0.2, 1)',
    normal:    '250ms cubic-bezier(0.4, 0, 0.2, 1)',
    slow:      '350ms cubic-bezier(0.4, 0, 0.2, 1)',
    colors:    'background-color 150ms cubic-bezier(0.4, 0, 0.2, 1), color 150ms cubic-bezier(0.4, 0, 0.2, 1), border-color 150ms cubic-bezier(0.4, 0, 0.2, 1)',
    transform: 'transform 250ms cubic-bezier(0.4, 0, 0.2, 1)',
    all:       'all 250ms cubic-bezier(0.4, 0, 0.2, 1)',
    rise:      '480ms cubic-bezier(0.2, 0.8, 0.2, 1)',
  },

  // Framer Motion variants
  variants: {
    fadeIn: {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit:    { opacity: 0 },
    },
    riseIn: {
      initial: { opacity: 0, y: 8 },
      animate: { opacity: 1, y: 0 },
      exit:    { opacity: 0, y: 8 },
    },
    slideUp: {
      initial: { opacity: 0, y: 20 },
      animate: { opacity: 1, y: 0 },
      exit:    { opacity: 0, y: 20 },
    },
    slideDown: {
      initial: { opacity: 0, y: -20 },
      animate: { opacity: 1, y: 0 },
      exit:    { opacity: 0, y: -20 },
    },
    scaleIn: {
      initial: { opacity: 0, scale: 0.95 },
      animate: { opacity: 1, scale: 1 },
      exit:    { opacity: 0, scale: 0.95 },
    },
  },
} as const;

export type Animation = typeof animation;
