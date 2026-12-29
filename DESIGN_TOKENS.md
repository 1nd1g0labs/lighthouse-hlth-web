# Design Tokens Reference — Alpine Scientific

**Version 2.0.0** · Last updated: 2026-04-25
**Source of truth:** `packages/ui/tailwind.config.js` (consumed by all apps via preset)
**Migration plan:** `docs/superpowers/plans/2026-04-25-alpine-scientific-tokens.md`

---

## Brand Direction

Alpine Scientific is the Lighthouse HLTH visual system. RMI-meets-clinical-audit. Forest authority, aspen restraint, hairline rigor. The previous Luminous Climate Clinical (Journal) palette has been retired — this is a clean break, not a soft deprecation. There is no Inter, no teal, no lighthouse beam gradient.

The system aims for the look of a peer-reviewed sustainability journal: serif headlines (Fraunces), monospace metrics (JetBrains Mono), neutral paper surfaces, hairline borders, and a single restrained gold accent (aspen) reserved for action.

---

## Color System

### Semantic aliases — what consumers reference

These are the names you should use in component code. Their values changed from Journal to Alpine; their CSS var names did not.

| Alias | Resolves to | Hex | Use for |
|---|---|---|---|
| `primary` | forest | `#1F3A2E` | Primary brand authority, dark surfaces, headings on light bg |
| `secondary` | moss | `#4A6B4F` | Supporting UI, nav inactive, success states |
| `accent` | aspen | `#D4A84A` | **CTA / focus / key callout. Reserved.** |
| `info` | glacier | `#5B8FA8` | Data-viz blue, informational callouts |
| `critical` | ember | `#C4633D` | Errors, critical warnings, high-impact metrics |
| `surface` | paper | `#F7F3E8` | **Dominant card / section surface** |
| `surface-elevated` | white | `#FFFFFF` | Modals and popovers only |
| `canvas` | bone | `#EFE9DC` | Page background (full-bleed only) |
| `text-primary` | slate | `#2A2E2A` | Body text, headings on light surfaces |
| `text-secondary` | stone | `#6B6F66` | Meta text, captions, secondary labels |
| `border` | line | `#D7CFBD` | Hairline borders (the default rule everywhere) |

### Alpine palette ramps

Each Alpine family ships full 50–900 ramps, mirroring the previous shape so utilities like `bg-forest-100`, `text-aspen-700`, `border-glacier-300` work everywhere.

**Forest** — primary brand authority

| 50 | 100 | 200 | 300 | 400 | **500** | 600 | 700 | 800 | 900 |
|---|---|---|---|---|---|---|---|---|---|
| `#EAEFEC` | `#CFD9D2` | `#9FB3A6` | `#6F8C7A` | `#456553` | **`#1F3A2E`** | `#1A3127` | `#142720` | `#0F1D18` | `#091310` |

**Moss** — secondary, supporting UI

| 50 | 100 | 200 | 300 | 400 | **500** | 600 | 700 | 800 | 900 |
|---|---|---|---|---|---|---|---|---|---|
| `#EEF1EE` | `#D8E0DA` | `#B2C2B5` | `#8BA391` | `#67866D` | **`#4A6B4F`** | `#3D5A41` | `#314833` | `#243625` | `#172418` |

**Aspen** — accent / CTA / focus (reserved)

| 50 | 100 | 200 | 300 | 400 | **500** | 600 | 700 | 800 | 900 |
|---|---|---|---|---|---|---|---|---|---|
| `#FCF6E5` | `#F8EBC2` | `#F0D685` | `#E5C162` | `#DCB453` | **`#D4A84A`** | `#B58E36` | `#8E6F28` | `#67501C` | `#403211` |

**Glacier** — data-viz blue

| 50 | 100 | 200 | 300 | 400 | **500** | 600 | 700 | 800 | 900 |
|---|---|---|---|---|---|---|---|---|---|
| `#EEF4F7` | `#D5E2EA` | `#ADC6D5` | `#85AAC0` | `#6E9CB4` | **`#5B8FA8`** | `#477489` | `#365A6B` | `#26414D` | `#172830` |

**Ember** — critical

| 50 | 100 | 200 | 300 | 400 | **500** | 600 | 700 | 800 | 900 |
|---|---|---|---|---|---|---|---|---|---|
| `#F8ECE5` | `#EFD3C2` | `#E0A88E` | `#D17D5A` | `#CB6E47` | **`#C4633D`** | `#A2502E` | `#7E3D22` | `#5A2B17` | `#36190C` |

### Neutrals (flat, not ramped)

| Token | Hex | Use |
|---|---|---|
| `bone` | `#EFE9DC` | Full-bleed page canvas |
| `paper` | `#F7F3E8` | Card surfaces, section backgrounds |
| `slate` | `#2A2E2A` | Text primary |
| `stone` | `#6B6F66` | Text secondary, emphatic borders |
| `line` | `#D7CFBD` | Hairline borders |

### Where to use what — usage rules

These are not suggestions. They are how the system stays coherent.

- **Aspen is reserved.** CTAs, focus rings, key callouts. Do not use it as a fill color, body text, supportive accent, or "make this pop" tool. If aspen appears in three places on one screen, two of them are wrong.
- **Forest is the only acceptable dark surface.** No navy, no `slate-900`, no near-black. Footer, hero overlays, dark nav — all forest.
- **Paper is the dominant surface.** Cards, sections, panels — paper. Bone is reserved for the full-bleed page canvas behind those cards. Pure white is for modals and popovers only — not for a "lighter card."
- **Hairline borders carry the structure.** Use `border-line` (or `.border-hairline`). Avoid heavy 2px borders. Avoid colored borders unless encoding meaning (status, scope).
- **Stone for body-secondary, slate for body-primary.** Don't reach for grayscale ramps. The neutral system is intentional.

### GHG scope colors — retuned to Alpine

Per Nick's 2026-04-25 direction, scope encoding moved from the Journal palette onto the Alpine ramp for system cohesion. This breaks chart memory across the prior /audit deck and any in-flight report templates — call it out when reviewing visual diffs.

| Scope | Token | Color | Hex |
|---|---|---|---|
| Scope 1 (Direct combustion) | `scope1` | moss | `#4A6B4F` |
| Scope 2 (Grid energy) | `scope2` | forest | `#1F3A2E` |
| Scope 3 (Supply chain) | `scope3` | aspen | `#D4A84A` |
| Waste | `waste` | glacier | `#5B8FA8` |

Each scope token also exposes `-bg`, `-light`, `-dark`, `-border` variants for badges and chart fills (see `packages/ui/src/tokens/colors.ts`).

---

## Typography

### Type stack

| Role | Family | CSS var | Used for |
|---|---|---|---|
| Display | Fraunces (serif) | `--font-display` | h1, h2, h3 only |
| Body | Geist (sans) | `--font-body` | h4–h6, paragraphs, UI labels, buttons |
| Mono | JetBrains Mono | `--font-mono` | Metrics, timestamps, citations, eyebrow labels |

Fraunces is loaded via `next/font/google` from `apps/web/app/layout.tsx`. Geist comes from the `geist/font/sans` npm package and is re-aliased to `--font-body`. JetBrains Mono comes from `next/font/google`. No `@import` font loading anywhere — all self-hosted via Next's font pipeline.

### Marketing scale (lighthousehlth.com)

| Token | Size | Family | Notes |
|---|---|---|---|
| `text-display-hero` | 64px | Fraunces 500 | Optional landing-page hero |
| `text-h1` | **48px** | Fraunces 500 | Hero / page title (retuned from Journal's 54px) |
| `text-h2` | 38px | Fraunces 500 | Section title |
| `text-h3` | 30px | Fraunces 500 | Subsection |
| `text-h4` | 24px | Geist 600 | Card header — switches to Geist (no Fraunces below h3) |
| `text-h5` | 20px | Geist 600 | |
| `text-h6` | 18px | Geist 600 | |
| `text-body-xl` | 20px | Geist 400 | Lead paragraph |
| `text-body-lg` | 18px | Geist 400 | Large body |
| `text-body` | 16px | Geist 400 | Standard body |
| `text-body-sm` | 14px | Geist 400 | Secondary body |

Letter-spacing on Fraunces headings is softer than Inter's: h1 lands at `-0.03em` (was `-0.045em` on Inter).

### App scale (app.lighthousehlth.com)

Dense scale optimized for dashboards. Same shape as the Journal app scale; no size changes.

- `text-app-page-title` 32px Geist 600
- `text-app-card-title` 20px Geist 600
- `text-app-body` 14px Geist 400 (default body for app)
- `text-app-metric` 28px **JetBrains Mono** 500
- `text-app-metric-hero` 36px **JetBrains Mono** 500
- `text-app-eyebrow` 11px **JetBrains Mono** 500 uppercase 0.16em tracking

### Rules

- Fraunces only on h1–h3. Never on body, never on UI controls, never on numbers.
- Mono on metrics, timestamps, citations, eyebrow labels.
- Geist on everything else.

---

## Motifs

These five patterns appear across the brand. Each has a single canonical home so duplication doesn't drift.

| Motif | Canonical | Token / class |
|---|---|---|
| Topographic page background | `styles.css` utility | `.bg-topo` — radial aspen + glacier whispers on bone |
| Rise-in entrance | Tailwind animation | `animate-rise-in` (480ms cubic-bezier(0.2, 0.8, 0.2, 1)) |
| Hairline border | Tailwind / styles utility | `border-line`, `.border-hairline` |
| Mono uppercase eyebrow | `.eyebrow` component utility | 11px JetBrains Mono, 0.16em tracking, uppercase, stone |
| Aspen focus ring | Base layer + `shadow-focus` | `*:focus-visible` outlines aspen 2px / `shadow-focus` |

The Alpine easing curve `cubic-bezier(0.2, 0.8, 0.2, 1)` is exposed as `ease-alpine` in Tailwind and `--lh-ease-alpine` in CSS. The standard `easeOut` curve is preserved for components that rely on the Material-style snap.

### Eyebrow example

```tsx
<span className="eyebrow">Operating Carbon · 2026 Q2</span>
```

### Topographic background

```tsx
<section className="bg-topo min-h-screen">
  {/* page contents float over the topo motif */}
</section>
```

---

## Beam Mark

The Lighthouse beam mark is the parent-brand icon. The Alpine specification:

- **Background:** forest `#1F3A2E`
- **Mark stroke:** aspen `#D4A84A`
- **Stroke width:** 2.8 (at 32px viewBox)
- **Geometry:** unchanged from prior — house silhouette + central beam + horizontal bar

Implementation: `apps/web/app/icon.tsx`. This is the favicon and Open Graph mark. Do not invert (no aspen background, no forest mark) without product approval.

---

## Spacing, Radii, Shadows

### Spacing
4px base unit. Scale is unchanged from Journal.

### Border Radius
Unchanged. `rounded-sm` (4px) → `rounded-3xl` (24px) + `rounded-full`.

### Shadows
**Single card-elevation tier.** The neumorphic stack from Journal (`shadow-soft`, `shadow-card-hover`, `shadow-button`, `shadow-kpi-card`, `shadow-facility-node`, all `shadow-inset-*`) has been removed. What's left:

| Token | Use |
|---|---|
| `shadow-card` | The only card-tier shadow. Pair with `border-line`. |
| `shadow-dropdown` | Popovers, select menus |
| `shadow-modal` | Modals, drawers |
| `shadow-tooltip` | Tooltips |
| `shadow-toast` | Toasts |
| `shadow-focus` | Aspen focus ring |
| `shadow-focus-offset` | Aspen ring with paper offset (busy backgrounds) |
| `shadow-focus-error` | Ember ring for validation errors |

Hairline borders carry the visual structure that neumorphic shadows used to.

---

## Migration Notes

### Removed (clean break, no soft-deprecation period)

The following tokens have been deleted from `packages/ui/src/tokens/colors.ts`, `tailwind.config.js`, and `styles.css`:

- `primary-soft` ramp and CSS vars
- `sustainability` ramp (replaced by moss + the `secondary` semantic alias)
- `lime` ramp (Lighthouse Beam accent)
- `lighthouseBeam`, `gradient-success`, `gradient-canvas`, `gradient-sustainability` gradients
- All neumorphic shadow variants (`soft`, `softSm`, `softLg`, `inset*`, `kpiCard`, `facilityNode`, `card-hover`, `button*`, `input*`, `nav`, `contextPanel`)
- The amber ramp as a brand token (Tailwind core `amber-*` is still available)
- `apps/web/tailwind.config.ts` local overrides: `navy`, the Journal teal `primary` ramp, Journal `canvas`, `product-carbon`, `product-footprint`, `product-capital`

### Kept

- `secondary` as a generic semantic alias (now resolves to moss)
- GHG scope tokens (retuned to Alpine values, names unchanged)
- App scale typography sizes (sizes preserved, families changed)
- All spacing, radius, z-index tokens

### What this affects

- The `/audit` page recolors automatically — its consumer reads the same semantic tokens, retuned scope colors will apply.
- The marketing pages (`/`, `/carbon`, `/contact`) had local Journal classes (`bg-navy`, `text-product-carbon`, `bg-primary-soft`) which were swept to Alpine equivalents (`bg-forest`, `text-forest`/`text-glacier`/`text-aspen`, `bg-forest-700`).
- Components in `packages/ui/src/components/**` that referenced `secondary-500` (Card sustainability variant, Alert sustainability variant, Progress sustainability variant) continue to work — `secondary` resolves to moss.

---

## See also

- `packages/ui/src/tokens/` — TypeScript token source
- `packages/ui/src/styles.css` — CSS custom properties + component utilities
- `packages/ui/dist/tokens/tokens.css` — generated CSS for non-React consumers (Framer, plain HTML)
- `apps/web/app/layout.tsx` — `next/font` wiring
- `docs/superpowers/plans/2026-04-25-alpine-scientific-tokens.md` — full migration plan

---

**Proprietary and Confidential**
© 2026 Indigo Labs LLC. All rights reserved.
