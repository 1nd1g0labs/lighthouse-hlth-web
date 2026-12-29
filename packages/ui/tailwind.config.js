/** @type {import('tailwindcss').Config} */

/**
 * Lighthouse Health Design System - Tailwind Configuration
 *
 * Version 2.0.0 - Alpine Scientific
 *
 * Brand direction: RMI-meets-clinical-audit. Forest authority, aspen restraint,
 * hairline rigor. Replaces the Luminous Climate Clinical (Journal) palette.
 *
 * Supports both lighthousehlth.com (marketing) and app.lighthousehlth.com (product).
 */

module.exports = {
  content: [
    './src/**/*.{js,jsx,ts,tsx}',
    './examples/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      // ========================================================================
      // COLORS — Alpine Scientific palette
      // ========================================================================
      colors: {
        // ─── ALPINE PRIMITIVES (50–900 ramps) ─────────────────────────────
        forest: {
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
        moss: {
          50:  '#EEF1EE',
          100: '#D8E0DA',
          200: '#B2C2B5',
          300: '#8BA391',
          400: '#67866D',
          500: '#4A6B4F',
          600: '#3D5A41',
          700: '#314833',
          800: '#243625',
          900: '#172418',
          DEFAULT: '#4A6B4F',
        },
        aspen: {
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
        glacier: {
          50:  '#EEF4F7',
          100: '#D5E2EA',
          200: '#ADC6D5',
          300: '#85AAC0',
          400: '#6E9CB4',
          500: '#5B8FA8',
          600: '#477489',
          700: '#365A6B',
          800: '#26414D',
          900: '#172830',
          DEFAULT: '#5B8FA8',
        },
        ember: {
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

        // ─── NEUTRALS (flat) ─────────────────────────────────────────────
        bone:  '#EFE9DC',
        paper: '#F7F3E8',
        slate: '#2A2E2A',
        stone: '#6B6F66',
        line:  '#D7CFBD',

        // ─── SEMANTIC ALIASES ────────────────────────────────────────────
        // Consumer API. Var names stable; values now Alpine.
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

        // SECONDARY — moss alias. Generic semantic name retained from
        // Journal-era so existing Card/Alert "sustainability" variants
        // continue to resolve. Value is Alpine moss; name is brand-neutral.
        secondary: {
          50:  '#EEF1EE',
          100: '#D8E0DA',
          200: '#B2C2B5',
          300: '#8BA391',
          400: '#67866D',
          500: '#4A6B4F',
          600: '#3D5A41',
          700: '#314833',
          800: '#243625',
          900: '#172418',
          DEFAULT: '#4A6B4F',
        },

        // SURFACES — paper-dominant
        canvas: {
          DEFAULT: '#EFE9DC', // bone — page bg
          light:   '#EFE9DC',
        },
        surface: {
          DEFAULT:  '#F7F3E8', // paper — dominant card surface
          elevated: '#FFFFFF', // modals/popovers only
          sunken:   '#EFE9DC', // bone — full-bleed sections
        },

        // BORDERS
        border: {
          DEFAULT: '#D7CFBD',
          subtle:  '#D7CFBD',
          muted:   '#C2B8A4',
          strong:  '#6B6F66',
        },

        // TEXT
        text: {
          DEFAULT:   '#2A2E2A',
          main:      '#2A2E2A',
          secondary: '#6B6F66',
          muted:     '#8A8E83',
          disabled:  '#B5B8AD',
          inverse:   '#EFE9DC',
        },

        // CRITICAL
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

        // NEUTRAL SCALE — bone-warm grayscale
        neutral: {
          0:   '#FFFFFF',
          50:  '#F7F3E8',
          100: '#EFE9DC',
          200: '#D7CFBD',
          300: '#B5B8AD',
          400: '#8A8E83',
          500: '#6B6F66',
          600: '#525650',
          700: '#3D413C',
          800: '#2A2E2A',
          900: '#1A1D1A',
          950: '#0E100E',
        },

        // STATUS aliases
        success: { light: '#D8E0DA', main: '#4A6B4F', dark: '#314833', DEFAULT: '#4A6B4F' },
        warning: { light: '#F8EBC2', main: '#D4A84A', dark: '#8E6F28', DEFAULT: '#D4A84A' },
        error:   { light: '#EFD3C2', main: '#C4633D', dark: '#7E3D22', DEFAULT: '#C4633D' },
        info:    { light: '#D5E2EA', main: '#5B8FA8', dark: '#365A6B', DEFAULT: '#5B8FA8' },

        // GHG SCOPES — retuned to Alpine ramp
        scope1: { DEFAULT: '#4A6B4F', light: '#B2C2B5', dark: '#314833', bg: '#EEF1EE', border: '#8BA391' }, // moss
        scope2: { DEFAULT: '#1F3A2E', light: '#9FB3A6', dark: '#142720', bg: '#EAEFEC', border: '#6F8C7A' }, // forest
        scope3: { DEFAULT: '#D4A84A', light: '#F0D685', dark: '#8E6F28', bg: '#FCF6E5', border: '#E5C162' }, // aspen
        waste:  { DEFAULT: '#5B8FA8', light: '#ADC6D5', dark: '#365A6B', bg: '#EEF4F7', border: '#85AAC0' }, // glacier
      },

      // ========================================================================
      // TYPOGRAPHY
      // ========================================================================
      fontFamily: {
        display: ['var(--font-display)', 'Fraunces', 'Newsreader', 'Georgia', '"Times New Roman"', 'serif'],
        body:    ['var(--font-body)', 'Geist', 'Inter Tight', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
        sans:    ['var(--font-body)', 'Geist', 'Inter Tight', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
        serif:   ['var(--font-display)', 'Fraunces', 'Newsreader', 'Georgia', 'serif'],
        mono:    ['var(--font-mono)', '"JetBrains Mono"', '"Fira Code"', 'Consolas', 'Monaco', 'monospace'],
      },

      fontSize: {
        // MARKETING SCALE — Fraunces-tuned
        'h1': ['48px', { lineHeight: '1.1em',  letterSpacing: '-0.03em' }],
        'h2': ['38px', { lineHeight: '1.2em',  letterSpacing: '-0.025em' }],
        'h3': ['30px', { lineHeight: '1.25em', letterSpacing: '-0.02em' }],
        'h4': ['24px', { lineHeight: '1.3em',  letterSpacing: '-0.015em' }],
        'h5': ['20px', { lineHeight: '1.35em', letterSpacing: '-0.01em' }],
        'h6': ['18px', { lineHeight: '1.4em',  letterSpacing: '-0.005em' }],

        'display-hero': ['64px', { lineHeight: '1.05em', letterSpacing: '-0.035em' }],

        'body-xl': ['20px', { lineHeight: '1.5em',  letterSpacing: '0em' }],
        'body-lg': ['18px', { lineHeight: '1.55em', letterSpacing: '0em' }],
        'body':    ['16px', { lineHeight: '1.6em',  letterSpacing: '0em' }],
        'body-sm': ['14px', { lineHeight: '1.65em', letterSpacing: '0em' }],

        // APP SCALE
        'app-page-title':     ['32px', { lineHeight: '1.2',  letterSpacing: '-0.02em' }],
        'app-panel-header':   ['24px', { lineHeight: '1.25', letterSpacing: '-0.02em' }],
        'app-card-title':     ['20px', { lineHeight: '1.3',  letterSpacing: '-0.015em' }],
        'app-section-header': ['18px', { lineHeight: '1.35', letterSpacing: '-0.01em' }],
        'app-widget-title':   ['16px', { lineHeight: '1.4',  letterSpacing: '0em' }],
        'app-small-header':   ['14px', { lineHeight: '1.4',  letterSpacing: '0em' }],
        'app-body-lg':        ['15px', { lineHeight: '1.5',  letterSpacing: '0em' }],
        'app-body':           ['14px', { lineHeight: '1.5',  letterSpacing: '0em' }],
        'app-body-sm':        ['13px', { lineHeight: '1.5',  letterSpacing: '0em' }],
        'app-body-xs':        ['12px', { lineHeight: '1.4',  letterSpacing: '0em' }],
        'app-metric-hero':    ['36px', { lineHeight: '1.1',  letterSpacing: '-0.03em' }],
        'app-metric':         ['28px', { lineHeight: '1.1',  letterSpacing: '-0.02em' }],
        'app-metric-sm':      ['20px', { lineHeight: '1.2',  letterSpacing: '-0.015em' }],
        'app-metric-unit':    ['14px', { lineHeight: '1.2',  letterSpacing: '0em' }],
        'app-table-header':   ['12px', { lineHeight: '1.4',  letterSpacing: '0.02em' }],
        'app-table-cell':     ['13px', { lineHeight: '1.4',  letterSpacing: '0em' }],
        'app-label':          ['12px', { lineHeight: '1.4',  letterSpacing: '0.02em' }],
        'app-badge':          ['11px', { lineHeight: '1.2',  letterSpacing: '0.03em' }],
        'app-caption':        ['11px', { lineHeight: '1.4',  letterSpacing: '0.01em' }],
        'app-eyebrow':        ['11px', { lineHeight: '1.2',  letterSpacing: '0.16em' }],

        // Standard sizes (back-compat)
        'xs':  '0.75rem',
        'sm':  '0.875rem',
        'base':'1rem',
        'lg':  '1.125rem',
        'xl':  '1.25rem',
        '2xl': '1.5rem',
        '3xl': '1.875rem',
        '4xl': '2.25rem',
        '5xl': '3rem',
        '6xl': '3.75rem',
        '7xl': '4.5rem',
      },

      lineHeight: {
        'h1': '1.1em',
        'h2': '1.2em',
        'h3': '1.25em',
        'h4': '1.3em',
        'h5': '1.35em',
        'h6': '1.4em',
        'body-xl': '1.5em',
        'body-lg': '1.55em',
        'body':    '1.6em',
        'body-sm': '1.65em',
        'none':    '1',
        'tight':   '1.25',
        'snug':    '1.375',
        'normal':  '1.5',
        'relaxed': '1.625',
        'loose':   '2',
      },

      letterSpacing: {
        'h1': '-0.03em',
        'h2': '-0.025em',
        'h3': '-0.02em',
        'h4': '-0.015em',
        'h5': '-0.01em',
        'h6': '-0.005em',
        'body':    '0em',
        'tighter': '-0.05em',
        'tight':   '-0.025em',
        'normal':  '0',
        'wide':    '0.025em',
        'wider':   '0.05em',
        'widest':  '0.1em',
        'eyebrow': '0.16em',
      },

      // ========================================================================
      // BORDER RADIUS
      // ========================================================================
      borderRadius: {
        'none':  '0',
        'sm':    '0.25rem',
        DEFAULT: '0.5rem',
        'md':    '0.625rem',
        'lg':    '0.75rem',
        'xl':    '1rem',
        '2xl':   '1.25rem',
        '3xl':   '1.5rem',
        'full':  '9999px',
      },

      // ========================================================================
      // SPACING (unchanged from Journal)
      // ========================================================================
      spacing: {
        '0.5':  '0.125rem',
        '1.25': '0.3125rem',
        '1.75': '0.4375rem',
        '2.25': '0.5625rem',
        '0':    '0',
        '1':    '0.25rem',
        '1.5':  '0.375rem',
        '2':    '0.5rem',
        '2.5':  '0.625rem',
        '3':    '0.75rem',
        '3.5':  '0.875rem',
        '4':    '1rem',
        '5':    '1.25rem',
        '6':    '1.5rem',
        '7':    '1.75rem',
        '8':    '2rem',
        '9':    '2.25rem',
        '10':   '2.5rem',
        '11':   '2.75rem',
        '12':   '3rem',
        '14':   '3.5rem',
        '16':   '4rem',
        '20':   '5rem',
        '24':   '6rem',
        '28':   '7rem',
        '32':   '8rem',
        '36':   '9rem',
        '40':   '10rem',
        '44':   '11rem',
        '48':   '12rem',
        '52':   '13rem',
        '56':   '14rem',
        '60':   '15rem',
        '64':   '16rem',
        '72':   '18rem',
        '80':   '20rem',
        '96':   '24rem',
      },

      // ========================================================================
      // BOX SHADOW — single card tier + overlay stack
      // ========================================================================
      boxShadow: {
        'none':     'none',
        // Single card-elevation tier
        'card':     '0 1px 2px 0 rgba(31, 58, 46, 0.04), 0 4px 12px -2px rgba(31, 58, 46, 0.06)',
        DEFAULT:    '0 1px 2px 0 rgba(31, 58, 46, 0.04), 0 4px 12px -2px rgba(31, 58, 46, 0.06)',
        // Overlay stack (functional elevation only)
        'dropdown': '0 8px 16px -4px rgba(31, 58, 46, 0.10), 0 2px 4px -2px rgba(31, 58, 46, 0.06)',
        'modal':    '0 24px 48px -12px rgba(31, 58, 46, 0.20), 0 8px 16px -8px rgba(31, 58, 46, 0.12)',
        'tooltip':  '0 4px 8px -2px rgba(31, 58, 46, 0.10)',
        'toast':    '0 8px 16px -4px rgba(31, 58, 46, 0.12)',

        // Focus rings (aspen)
        'focus':         '0 0 0 2px rgba(212, 168, 74, 0.85)',
        'focus-offset':  '0 0 0 2px #F7F3E8, 0 0 0 4px rgba(212, 168, 74, 0.85)',
        'focus-error':   '0 0 0 2px rgba(196, 99, 61, 0.75)',
      },

      // ========================================================================
      // ANIMATION
      // ========================================================================
      animation: {
        'fade-in':         'fadeIn 250ms cubic-bezier(0, 0, 0.2, 1)',
        'rise-in':         'riseIn 480ms cubic-bezier(0.2, 0.8, 0.2, 1)',
        'slide-in-bottom': 'slideInBottom 300ms cubic-bezier(0, 0, 0.2, 1)',
        'slide-in-top':    'slideInTop 300ms cubic-bezier(0, 0, 0.2, 1)',
        'slide-in-left':   'slideInLeft 300ms cubic-bezier(0, 0, 0.2, 1)',
        'slide-in-right':  'slideInRight 300ms cubic-bezier(0, 0, 0.2, 1)',
        'scale-in':        'scaleIn 200ms cubic-bezier(0, 0, 0.2, 1)',
      },

      keyframes: {
        fadeIn: {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
        riseIn: {
          '0%':   { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideInBottom: {
          '0%':   { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)',    opacity: '1' },
        },
        slideInTop: {
          '0%':   { transform: 'translateY(-10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)',     opacity: '1' },
        },
        slideInLeft: {
          '0%':   { transform: 'translateX(-10px)', opacity: '0' },
          '100%': { transform: 'translateX(0)',     opacity: '1' },
        },
        slideInRight: {
          '0%':   { transform: 'translateX(10px)', opacity: '0' },
          '100%': { transform: 'translateX(0)',    opacity: '1' },
        },
        scaleIn: {
          '0%':   { transform: 'scale(0.95)', opacity: '0' },
          '100%': { transform: 'scale(1)',    opacity: '1' },
        },
      },

      transitionTimingFunction: {
        'alpine':  'cubic-bezier(0.2, 0.8, 0.2, 1)',
        'ease-out-fn': 'cubic-bezier(0, 0, 0.2, 1)',
      },

      // ========================================================================
      // BACKGROUND IMAGE — topographic motif
      // ========================================================================
      backgroundImage: {
        // Subtle topographic page background — aspen + glacier whispers on bone
        'topo': 'radial-gradient(at 20% 30%, rgba(212, 168, 74, 0.08), transparent 50%), radial-gradient(at 80% 70%, rgba(91, 143, 168, 0.08), transparent 50%)',
        // Forest authority gradient (use sparingly — landing hero, footer)
        'gradient-forest': 'linear-gradient(135deg, #1F3A2E 0%, #142720 100%)',
        // Aspen-on-forest — beam mark backdrop
        'gradient-beam':   'linear-gradient(135deg, #1F3A2E 0%, #4A6B4F 100%)',
      },

      // ========================================================================
      // Z-INDEX
      // ========================================================================
      zIndex: {
        'base':           '0',
        'dropdown':       '1000',
        'sticky':         '1100',
        'fixed':          '1200',
        'modal-backdrop': '1300',
        'modal':          '1400',
        'popover':        '1500',
        'tooltip':        '1600',
        'toast':          '1700',
      },

      // ========================================================================
      // OUTLINE
      // ========================================================================
      outlineOffset: {
        '3': '3px',
      },
    },
  },
  plugins: [],
};
