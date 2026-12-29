# Alpine Scientific — Token Migration Plan

**Date:** 2026-04-25
**Author:** Wren (Creative Director)
**Supersedes:** `2026-04-10-brand-elevation.md` (Journal direction)
**Status:** Draft — awaiting Nick's review. No source files modified.

---

## 0. Context (read first)

- Brand pivot recorded in `~/.claude/.../memory/project_brand_elevation.md`. Pre-traction; clean swap is safe.
- Reference implementation: `tmp/decarb-audit-artifact.tsx` (PALETTE const lines 34–45, FONT_STACK_* lines 47–49).
- Current tokens are already centralized in `packages/ui/src/tokens/*` and consumed via `packages/ui/src/styles.css` + `packages/ui/tailwind.config.js`. `apps/web/tailwind.config.ts` uses `presets: [uiConfig]` (good — single source of truth) but **also redefines `primary`, `canvas`, `navy` locally** (line 16–35). That local override block is the main hotspot.
- Existing color shape: 50–900 ramps with `DEFAULT` per family + flat `surface/border/text` semantic blocks + GHG scopes preserved.
- Audit consumer: the agentic-engineer's `/audit` port will read these tokens. Anything renamed needs to land before that work begins.

---

## 1. Color token mapping

### 1a. Alpine raw palette → `colors.ts` ramps

Mirror the existing 50–900 shape so every Alpine color has hover/active/border variants. Hex values below are derived from each Alpine seed (HSL-stepped — final hexes to be tuned by Nick in review).

| Family | Seed (Alpine) | Role | Notes |
|---|---|---|---|
| `forest` | `#1F3A2E` (500) | Primary brand, headers, dark surfaces | full 50–900 ramp |
| `moss` | `#4A6B4F` (500) | Secondary, supporting UI, nav inactive | full ramp |
| `aspen` | `#D4A84A` (500) | **Accent / CTA / focus only — do not water down** | full ramp; 600/700 for hover/active on gold buttons |
| `glacier` | `#5B8FA8` (500) | Data-viz blue, "Colorado context" callouts | full ramp |
| `ember` | `#C4633D` (500) | Critical / high-impact warnings | full ramp |

### 1b. Neutrals & surfaces (flat, not ramped)

| Token | Hex | Replaces (Journal) |
|---|---|---|
| `bone` | `#EFE9DC` | warm canvas background (page bg) |
| `paper` | `#F7F3E8` | card surface (replaces `#FFFFFF` on marketing) |
| `slate` | `#2A2E2A` | text-primary (replaces `#0F172A`) |
| `stone` | `#6B6F66` | text-secondary (replaces `#475569`) |
| `line` | `#D7CFBD` | hairline borders (replaces `#E2E8F0`) |

### 1c. Semantic aliases (this is what consumers reference)

Keep consumers off Alpine names. Add a `semantic` block at the top of `colors.ts`:

```ts
primary:    forest.500     // #1F3A2E
secondary:  moss.500       // #4A6B4F
accent:     aspen.500      // #D4A84A
info:       glacier.500    // #5B8FA8
critical:   ember.500      // #C4633D

bg-canvas:    bone          // #EFE9DC
bg-surface:   paper         // #F7F3E8
bg-elevated:  '#FFFFFF'     // for modals/popovers only

text-primary:    slate
text-secondary:  stone
text-muted:      stone with 0.7 alpha (or moss.400)
text-inverse:    bone

border-subtle: line
border-strong: stone
```

CSS vars rename: `--lh-color-primary`, `--lh-color-accent`, `--lh-color-canvas`, `--lh-color-surface`, `--lh-color-text-primary`, `--lh-color-border`. **Keep var names stable across the Journal→Alpine swap** so downstream consumers (including `/audit`) don't rebreak — only the values change.

### 1d. What stays / what goes

**Keep as-is:** GHG scope colors (Scope 1/2/3/Waste) — these are protocol-driven, not brand. Confirm with Nick whether to retune them to feel "Alpine-adjacent" or keep current values.

**Remove:** `primary-soft`, `lime`, `lighthouseBeam` gradient, all soft-shadow gradient tokens, the Inter-driven Luminous Climate Clinical commentary block in `colors.ts` (lines 1–17 + 363–389).

**Deprecate (one release with `@deprecated` JSDoc, then drop):** `primarySoft`, `sustainability`, `lime`, `accent` (legacy amber alias), `secondary` (legacy green alias). See open question Q3.

---

## 2. Typography

### 2a. Font roles

| Role | Family | Used for |
|---|---|---|
| `--font-display` | Fraunces (serif) | h1, h2, h3 only — kept from Journal |
| `--font-body` | Geist (sans) | all body, h4–h6, UI |
| `--font-mono` | JetBrains Mono | eyebrows, metrics, timestamps, citations |

### 2b. Loading strategy — recommend `next/font/google`

Current state: `apps/web/app/layout.tsx:11` already loads Inter via `next/font/google` with `--font-inter` CSS var. `packages/ui/src/styles.css:239–240` *also* `@import`s Inter + JetBrains Mono from Google Fonts (double-load).

**Recommendation:** keep `next/font/google` in `apps/web/app/layout.tsx` (replace `Inter` with `Fraunces` + `Geist` + `JetBrains_Mono`, expose as `--font-display`, `--font-body`, `--font-mono`). **Drop the `@import` statements from `styles.css:239–240`** — they're slower (no preload, no self-host, no font-display:swap optimization) and create duplicate requests. The `tmp/decarb-audit-artifact.tsx` uses `@import` because it's a standalone artifact; production should not.

Storybook gets its own `next/font` shim (preview.tsx) or falls back to web `@import` since it doesn't run inside Next — see §6.

### 2c. Token files

- `typography.ts`: replace all `fontFamily: 'Inter'` strings with `var(--font-body)`, h1–h3 with `var(--font-display)`, all `metric*` and `timestamp` with `var(--font-mono)`. Line heights and sizes for the marketing scale need a Fraunces tune-up — Fraunces at 54px feels heavier than Inter at 54px; recommend dropping h1 from 54→48px and tightening letter-spacing to `-0.03em` (less aggressive than Inter's `-0.045em`).
- `styles.css`: rename `--lh-font-sans` → `--lh-font-body`, add `--lh-font-display`, keep `--lh-font-mono`.

---

## 3. Motif tokens

The artifact repeats five motifs. Each gets a single home so we don't fight duplication later.

| Motif | Lives in | Token / class name |
|---|---|---|
| Topographic gradient bg | `styles.css` `@layer utilities` | `.bg-topo` — `radial-gradient(at 20% 30%, rgba(212,168,74,0.08), transparent 50%), radial-gradient(at 80% 70%, rgba(91,143,168,0.08), transparent 50%), var(--lh-color-canvas)` |
| Rise-in 480ms entrance | `animation.ts` + Tailwind `keyframes` | `animation: 'rise-in': 'riseIn 480ms cubic-bezier(0.2,0.8,0.2,1)'` — keyframe `from { opacity:0; transform: translateY(8px) }` |
| Hairline border | `styles.css` utility | `.border-hairline { border: 1px solid var(--lh-color-border) }` — also exposed via `border-line` Tailwind utility |
| Mono uppercase eyebrow | `styles.css` `@layer components` | `.eyebrow { font-family: var(--lh-font-mono); font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase; color: var(--lh-color-text-secondary) }` |
| Aspen focus ring | `styles.css` base + Tailwind `boxShadow.focus` | `*:focus-visible { outline: 2px solid var(--lh-color-accent); outline-offset: 2px }` — also `--lh-shadow-focus: 0 0 0 2px var(--lh-color-accent)` |

The artifact's `easeOut` cubic-bezier `(0.2, 0.8, 0.2, 1)` is **distinct** from the current `(0, 0, 0.2, 1)`. Add as `easing.alpine` in `animation.ts` rather than overwriting `easeOut` — some existing components rely on the snappier curve.

---

## 4. Tailwind config changes (`packages/ui/tailwind.config.js`)

**Remove:**
- `primary` deep teal ramp + `primary-soft` (lines 24–51)
- `sustainability` (lines 53–66)
- `lime` (lines 69–81)
- `secondary` legacy (lines 215–227)
- `accent` legacy (lines 228–240)
- `backgroundImage.lighthouse-beam`, `gradient-success`, `gradient-canvas` (lines 486–490)
- All `boxShadow.soft*`, `kpi-card`, `facility-node`, `card`, `card-hover` (the soft neumorphic shadows don't fit Alpine — flatten to standard elevation only). Keep `sm/md/lg/xl/2xl`, `dropdown`, `modal`, `focus`, `focus-offset`, `focus-error`.

**Add:**
- `colors.forest`, `moss`, `aspen`, `glacier`, `ember` (50–900 ramps)
- `colors.bone`, `paper`, `slate`, `stone`, `line` (flat)
- Semantic `colors.primary` → forest, `colors.accent` → aspen, etc. (preserves `bg-primary` utility for consumers; **value changes, name does not**)
- `fontFamily.display: ['var(--font-display)', 'Fraunces', 'Newsreader', 'Georgia', 'serif']`
- `fontFamily.body: ['var(--font-body)', 'Geist', 'Inter Tight', '-apple-system', 'sans-serif']`
- `fontFamily.sans: same as body` (back-compat)
- `keyframes.riseIn`, `animation['rise-in']: 'riseIn 480ms cubic-bezier(0.2,0.8,0.2,1)'`
- `transitionTimingFunction.alpine: 'cubic-bezier(0.2,0.8,0.2,1)'`
- `backgroundImage.topo: <radial gradient string>`

**Result:** utilities like `bg-forest`, `bg-forest-700`, `text-aspen`, `border-line`, `bg-bone`, `bg-paper`, `font-display`, `animate-rise-in`, `bg-topo` all become available.

---

## 5. `apps/web` sweep plan

`apps/web/tailwind.config.ts` redefines colors locally (`navy`, `primary` teal ramp, `canvas`, `product-carbon`). After step 4 lands, this entire `theme.extend.colors` block (lines 14–35) should be **deleted** — preset from `packages/ui` covers it. The `font-inter` reference (line 37) becomes `var(--font-body)`.

### Find/replace targets

```bash
# from /Users/nmvinson/Projects/IndigoLabs/lighthouse_hlth/lighthouse-hlth-web

# 1. Hardcoded Journal hexes
grep -rn -E "#0B1D2E|#0A7E8C|#FAFAF7|#1A9FAB|#057C8B" apps/web --include="*.ts" --include="*.tsx" --include="*.css" --include="*.mdx"

# 2. Inter font references
grep -rn -E "font-inter|--font-inter|'Inter'|\"Inter\"" apps/web --include="*.ts" --include="*.tsx" --include="*.css"

# 3. Tailwind class consumers of Journal-only tokens
grep -rn -E "bg-navy|text-navy|bg-product-carbon|primary-soft" apps/web --include="*.ts" --include="*.tsx" --include="*.mdx"

# 4. Legacy gradients & soft shadows (delete usage)
grep -rn -E "lighthouse-beam|gradient-success|shadow-soft|shadow-card-hover" apps/web --include="*.ts" --include="*.tsx"
```

### Known hits from initial scan

- `apps/web/tailwind.config.ts:16,18,24,31,32,37` — local color overrides + font-inter
- `apps/web/app/layout.tsx:11` — `--font-inter` Next.js font import
- `apps/web/app/icon.tsx:16,25` — favicon hardcodes `#0B1D2E` background + `#0A7E8C` stroke (visible at every browser tab — high priority)
- `apps/web/app/globals.css:7` — body font-family references `--font-inter`

`apps/web/content/**/*.mdx` may have inline color refs in MDX components — sweep before declaring done.

---

## 6. Storybook + visual regression

**Current state:** `storybook-static/` exists at repo root (built artifact). 21+ component stories live in `packages/ui/src/components/**/*.stories.tsx` (Button, Card, MetricCard, ConnectorCard, GHGCategoryBadge, NormalizedKpiCard, AlertCard, etc.).

### Verification steps

1. After token swap, run `npm run storybook` and visually check each existing story. Stories that reference `bg-primary` will recolor automatically (semantic alias). Stories that hardcode `bg-primary-500` (teal) will turn forest — visually correct.
2. Stories that hardcode legacy classes (`bg-lighthouse-beam`, `text-sustainability-500`, `shadow-soft-lg`) will **silently fail to apply styles** once those Tailwind utilities are removed. Grep first:
   ```bash
   grep -rn -E "lighthouse-beam|sustainability-|primary-soft|lime-|shadow-soft" packages/ui/src/components --include="*.tsx"
   ```
3. Add a new `tokens.stories.tsx` showcasing the Alpine palette swatches, type ramp (Fraunces vs Geist vs Mono), and motif demos (eyebrow, hairline, rise-in, focus ring, topo bg). Acts as regression baseline.
4. **Storybook font loading:** `preview.tsx` needs Fraunces/Geist/JetBrains Mono — Storybook doesn't run inside Next, so add a `<link>` to Google Fonts in `.storybook/preview-head.html` (or self-host woff2). Don't rely on `next/font` here.
5. If Chromatic is wired (CLAUDE.md mentions it as recommended): one snapshot run before the swap, one after. Diff is the brand audit.

---

## 7. `DESIGN_TOKENS.md` rewrite — outline

Replace the current "Luminous Climate Clinical" framing. Sections:

1. **Brand direction** — one paragraph: Alpine Scientific = RMI-meets-clinical-audit. Forest authority, aspen restraint, hairline rigor.
2. **Color system**
   - Semantic aliases (what to use) — `primary`, `accent`, `text-primary`, `border`, etc.
   - Alpine palette ramps (what they map to) — forest, moss, aspen, glacier, ember + neutrals
   - Usage rules: "**Aspen reserved for CTA, focus, and key callouts. Don't water it down.**" "Forest is the only acceptable dark surface — no navy, no slate-900." "Bone is page bg; paper is card surface; pure white only inside modals."
   - GHG scope colors (unchanged, protocol-driven)
3. **Typography**
   - Fraunces: h1–h3 only, never body
   - Geist: everything else
   - JetBrains Mono: metrics, timestamps, eyebrow labels, citations
   - Marketing scale + app scale tables (unchanged structure, retuned sizes)
4. **Motifs** — topo bg, rise-in, hairlines, eyebrows, focus ring (with code snippets)
5. **Spacing / radii / shadows** — radii unchanged; shadows simplified to standard elevation (no neumorphic)
6. **Migration notes** — what was deprecated, link to this plan
7. **Footer** — Proprietary, © Indigo Labs

Target length: ~200 lines (current is 152; new system has more semantic surface area).

---

## 8. Rollout sequence

Each step is its own PR. Steps marked **[B]** block the `/audit` port; steps marked **[P]** can run in parallel.

1. **[B] Tokens — values only.** Update `colors.ts`, `typography.ts`, `animation.ts`, `styles.css`, `tailwind.config.js`. Keep all current export names; only values change. Add Alpine families as new exports. Run `npm run build` in `packages/ui`, verify `dist/tokens/tokens.css` regenerates clean. **Rollback:** `git revert` — no consumer changes yet, so it's a one-commit revert.
2. **[B] Next.js font swap.** `apps/web/app/layout.tsx` — replace Inter import with Fraunces + Geist + JetBrains Mono via `next/font/google`, expose three CSS vars. Drop `@import` lines from `packages/ui/src/styles.css`. **Rollback:** revert layout.tsx + restore `@import` block.
3. **[B] `apps/web/tailwind.config.ts` cleanup.** Delete the local `theme.extend.colors` and `fontFamily` blocks — preset now provides everything. **Rollback:** revert single file.
4. **[P] Favicon.** `apps/web/app/icon.tsx` — swap `#0B1D2E` → forest, `#0A7E8C` → aspen (or moss — Nick's call on the lighthouse beam mark color). **Rollback:** trivial.
5. **[P] Storybook tokens story + preview-head font load.** New `tokens.stories.tsx` documenting the system. **Rollback:** delete file.
6. **[P] DESIGN_TOKENS.md rewrite.** Doc only. **Rollback:** trivial.
7. **[P] Sweep `apps/web/content/**/*.mdx`** for any inline Journal colors. Manual review.
8. **[B] Deprecation pass.** After 1–2 weeks of Alpine running clean, drop `primarySoft`, `sustainability`, `lime`, `lighthouseBeam` legacy exports from `colors.ts`. Major version bump on `packages/ui`.

**Critical path for `/audit` port:** steps 1, 2, 3 must land first. Steps 4–7 do not block `/audit` consumption.

---

## 9. Open questions for Nick

1. **GHG scope colors** — keep current Scope 1 amber / Scope 2 blue / Scope 3 teal, or retune toward Alpine (e.g., Scope 1 → ember, Scope 2 → glacier, Scope 3 → moss)? Retuning makes the system more cohesive but breaks chart memory across the existing /audit deck and the artifact.
2. **Pure white surfaces** — keep `#FFFFFF` for modals/popovers/elevated cards, or go all-paper? Artifact uses paper for cards; modal contrast may want pure white.
3. **Deprecation window** — drop `primarySoft`/`sustainability`/`lime` immediately (clean break, pre-traction) or one-release-deprecated path for safety? Recommend **clean break** given pre-traction status.
4. **Fraunces weights** — artifact uses default; recommend loading 400/500/600 only (skip 700+ — Fraunces gets aggressive past semibold).
5. **h1 size retune** — Fraunces at Inter's 54px feels heavy. Drop to 48px, or keep 54 and trust the weight reduction?
6. **Lighthouse beam mark color** — staying as parent brand icon per memory; what color? Forest mark on bone bg, or aspen mark on forest bg for the inverted lockup?
7. **Soft neumorphic shadows** — kill all of them (recommended; doesn't match Alpine austerity), or keep one card-shadow tier for the app dashboard side?
8. **Decarb Audit artifact font import** — artifact uses Google Fonts `@import` inline. When we port `/audit` to apps/web, switch to shared `next/font` vars, not standalone `@import`. Confirm.

---

*Plan ends. No source files touched. Awaiting review.*
