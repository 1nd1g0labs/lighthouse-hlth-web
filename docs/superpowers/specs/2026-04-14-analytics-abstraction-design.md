# Analytics Abstraction Layer Design

**Date:** 2026-04-14
**Status:** Draft
**Scope:** Lighthouse HLTH monorepo (`lighthouse-hlth-web`)

## Problem

No analytics instrumentation exists. Cold LinkedIn outreach is running with zero visibility into whether it drives site visits. CliniCarbon has a CTA-to-purchase funnel with no measurement. The 90-day validation gate (10 paying customers by July 10, 2026) requires data, not intuition.

## Goals

1. Track the marketing-to-product funnel as a continuous flow (page views, CTA clicks, cal bookings, CliniCarbon purchases)
2. See actual on-site behavior (session replay, heatmaps)
3. Attribute traffic to sources (UTM from LinkedIn DMs, email, Paul McRae referrals)
4. Feature flags and A/B testing capability for later use
5. Vendor-swappable without rewriting consuming code (PostHog first, Statsig or others later)

## Non-Goals

- Cross-platform SDK (React Native / iOS is a separate project)
- Server-side feature flag evaluation (no authenticated routes yet)
- Published npm package (internal monorepo package only)
- Custom analytics dashboard (PostHog's dashboard is sufficient)

## Decision: PostHog as First Provider

Rationale documented in conversation (2026-04-14). PostHog selected over Statsig and GA4 based on: all-in-one coverage (analytics + replay + heatmaps + flags), best-in-class Next.js App Router support, self-hostable for healthcare data residency questions, public HIPAA BAA, and generous free tier (1M events, 5K recordings/mo).

## Architecture

### Package Location

```
packages/analytics/
  package.json              # @lighthouse-hlth/analytics, private, workspace-linked
  tsconfig.json
  src/
    types.ts                # AnalyticsProvider interface + config types
    context.tsx             # React context + provider component
    hooks.ts                # useAnalytics(), useFeatureFlag()
    page-tracker.tsx        # Auto page view tracking (App Router pathname changes)
    utm.ts                  # UTM parameter extraction and persistence
    adapters/
      posthog.ts            # PostHog adapter
      noop.ts               # Console-logging adapter for development
    index.ts                # Public barrel export
```

### Provider Interface

```typescript
interface AnalyticsConfig {
  apiKey: string
  apiHost?: string            // Custom PostHog host or proxy
  sessionReplay?: boolean     // Default: true in production
  heatmaps?: boolean          // Default: true in production
  debug?: boolean             // Default: false
}

interface AnalyticsAdapter {
  init(config: AnalyticsConfig): void
  identify(userId: string, traits?: Record<string, unknown>): void
  track(event: string, properties?: Record<string, unknown>): void
  page(name?: string, properties?: Record<string, unknown>): void
  getFeatureFlag(key: string): boolean | string | undefined
  reset(): void
}
```

Six methods. That is the entire contract. Every adapter implements this interface.

### What Lives Inside vs Outside the Abstraction

**Inside (abstracted):** `track()`, `identify()`, `page()`, `getFeatureFlag()`, `reset()`. These are common to every analytics vendor.

**Outside (adapter-specific):** Session replay configuration, heatmap rendering, A/B test variant assignment UI, advanced PostHog toolbar. These are configured in the adapter's `init()` method and managed in the vendor's dashboard. Attempting to abstract them creates a leaky abstraction that fights the SDK.

### React Integration

**Provider component** wraps the app in `layout.tsx`:

```tsx
// apps/web/app/layout.tsx
import { AnalyticsProvider } from '@lighthouse-hlth/analytics'
import { PostHogAdapter } from '@lighthouse-hlth/analytics/adapters/posthog'
import { NoopAdapter } from '@lighthouse-hlth/analytics/adapters/noop'

const adapter = process.env.NODE_ENV === 'production'
  ? new PostHogAdapter({
      apiKey: process.env.NEXT_PUBLIC_POSTHOG_KEY!,
      sessionReplay: true,
      heatmaps: true,
    })
  : new NoopAdapter()
```

**Hooks** are the public API for components:

```tsx
// Any component
const { track } = useAnalytics()
track('clinicarbon_cta_click', { source: 'homepage', variant: 'hero' })
```

```tsx
// Feature flag check
const showNewPricing = useFeatureFlag('new-pricing-page')
```

**PageTracker** component auto-fires page views on Next.js App Router route changes by listening to `usePathname()`. Mounted once inside the provider. Attaches UTM parameters from the initial landing URL to every page view.

### UTM Handling

On first page load, `utm.ts` extracts `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content` from `window.location.search` and stores them in `sessionStorage`. These are attached as properties to every `page()` and `track()` call for the duration of the session.

This enables attribution queries like: "How many CliniCarbon CTA clicks came from LinkedIn DM campaigns?"

### Noop Adapter

In development (`NODE_ENV !== 'production'`), the noop adapter logs all analytics calls to `console.debug` with a `[analytics]` prefix. This prevents polluting PostHog with localhost events while keeping the call sites visible during development.

```
[analytics] page: /clinicarbon { utm_source: "linkedin", utm_medium: "dm" }
[analytics] track: clinicarbon_cta_click { source: "homepage" }
```

### Environment Variables

```
NEXT_PUBLIC_POSTHOG_KEY=phc_...        # PostHog project API key
NEXT_PUBLIC_POSTHOG_HOST=              # Optional: custom host (default: https://us.i.posthog.com)
```

Only two env vars. Both `NEXT_PUBLIC_` prefixed since this is client-side only.

## Event Taxonomy (Initial)

Standardized event names for the marketing site. Additional events added as features ship.

### Global Events

| Event | Properties | Trigger |
|-------|-----------|---------|
| `page_view` | `path`, `title`, `utm_*` | Auto (PageTracker) |
| `cta_click` | `cta_id`, `source_page`, `destination` | Manual on CTA buttons |
| `cal_booking_click` | `source_page`, `cal_link` | Calendar link clicks |
| `demo_video_play` | `source_page`, `video_id` | Demo video play (if embedded) |
| `contact_form_submit` | `source_page` | Contact form submission |

### CliniCarbon Funnel (`/carbon`)

Dedicated funnel for measuring market appetite for the emission factor product.

| Event | Properties | Trigger |
|-------|-----------|---------|
| `clinicarbon_page_view` | `utm_*`, `referrer` | Landing on `/carbon` (auto, via PageTracker path match) |
| `clinicarbon_scroll_depth` | `depth` (25, 50, 75, 100) | Scroll milestones on `/carbon` |
| `clinicarbon_sample_click` | `sample_type` | Clicking sample data / preview content |
| `clinicarbon_pricing_view` | `source_section` | Pricing section enters viewport |
| `clinicarbon_purchase_click` | `plan`, `price` | Purchase/download CTA click |
| `clinicarbon_purchase_complete` | `plan`, `price`, `payment_method` | Purchase confirmed (if trackable client-side) |

**PostHog funnel definition:** `clinicarbon_page_view` -> `clinicarbon_scroll_depth (75+)` -> `clinicarbon_pricing_view` -> `clinicarbon_purchase_click` -> `clinicarbon_purchase_complete`

This funnel answers: "Of people who land on `/carbon`, how many engage with the content, how many reach pricing, and how many convert?" Combined with UTM data, it shows which acquisition channels drive purchase intent vs. tire-kickers.

## Swapping Vendors

To replace PostHog with Statsig (or any other provider):

1. Create `adapters/statsig.ts` implementing `AnalyticsAdapter`
2. Change the import in `layout.tsx` from `PostHogAdapter` to `StatsigAdapter`
3. Update env vars

No consuming component code changes. No hook changes. No event taxonomy changes.

## Dependencies

**New package (`packages/analytics`):**
- `posthog-js` (peer dependency, installed by consuming app)

**Updated package (`apps/web`):**
- `posthog-js` (direct dependency)
- `@lighthouse-hlth/analytics` (workspace dependency)

## Build & Deployment

The package uses `tsup` (matching the existing `packages/ui` build tooling) to produce ESM + CJS outputs with TypeScript declarations. The `exports` field in `package.json` provides subpath exports so adapters can be imported directly:

```typescript
import { AnalyticsProvider, useAnalytics } from '@lighthouse-hlth/analytics'
import { PostHogAdapter } from '@lighthouse-hlth/analytics/adapters/posthog'
```

**Vercel:** Zero additional deployment config. Vercel auto-detects npm workspaces and bundles `packages/analytics` into the `apps/web` build. The only Vercel-side action is adding `NEXT_PUBLIC_POSTHOG_KEY` to the project's environment variables.

## Testing

- **Unit tests:** Verify noop adapter logs correctly, hooks throw outside provider, UTM extraction handles edge cases
- **Integration:** Verify PostHog adapter calls `posthog.capture()` with correct arguments (mock `posthog-js`)
- **No E2E analytics tests** -- verifying PostHog receives events is done in the PostHog dashboard, not in test suites

## What This Enables

Once deployed, the following becomes immediately visible in the PostHog dashboard:
- Traffic volume and sources (are LinkedIn DMs driving visits?)
- Page-level engagement (which pages hold attention, which bounce?)
- CliniCarbon funnel (landing -> CTA click -> purchase intent)
- Session recordings of real user behavior (the heatmap/funnel request)
- UTM attribution (which specific campaign, which Paul McRae referral link?)
