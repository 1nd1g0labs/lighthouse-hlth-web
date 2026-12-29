import type { Config } from 'tailwindcss';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const uiConfig = require('../../packages/ui/tailwind.config.js');

/**
 * apps/web Tailwind config — Alpine Scientific.
 *
 * Inherits the full token system from packages/ui. Local overrides have been
 * removed (the Journal-era `navy`, `primary` teal ramp, `canvas` cream,
 * `product-carbon` etc. are gone — preset now provides Alpine forest, paper,
 * line, etc.).
 *
 * Font CSS vars (--font-display, --font-body, --font-mono) are wired in
 * apps/web/app/layout.tsx via next/font/google.
 */
const config: Config = {
  presets: [uiConfig as Config],
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './content/**/*.mdx',
    '../../packages/ui/src/**/*.{ts,tsx}',
  ],
};

export default config;
