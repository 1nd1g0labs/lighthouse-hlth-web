# Analytics Abstraction Layer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add vendor-agnostic analytics to the Lighthouse HLTH marketing site with PostHog as the first provider, including CliniCarbon funnel tracking, session replay, heatmaps, and UTM attribution.

**Architecture:** New `packages/analytics` workspace package exposes a React context/hooks API backed by swappable adapters. PostHog is the production adapter; a noop adapter logs to console in development. The package integrates into `apps/web/app/layout.tsx` as a provider wrapping the app. CliniCarbon-specific funnel events are instrumented on the `/carbon` page via reusable tracking components.

**Tech Stack:** TypeScript, React 18, Next.js 15 App Router, PostHog (`posthog-js`), tsup (build), Vitest (tests)

**Spec:** `docs/superpowers/specs/2026-04-14-analytics-abstraction-design.md`

---

## File Structure

```
packages/analytics/
  package.json
  tsconfig.json
  tsup.config.ts
  vitest.config.ts
  src/
    types.ts                    # AnalyticsAdapter interface, AnalyticsConfig, event property types
    utm.ts                      # UTM parameter extraction + sessionStorage persistence
    adapters/
      noop.ts                   # Console-logging adapter for dev
      posthog.ts                # PostHog adapter wrapping posthog-js
    context.tsx                 # React context + AnalyticsProvider component
    hooks.ts                    # useAnalytics(), useFeatureFlag()
    page-tracker.tsx            # Auto page view on App Router route changes
    tracking/
      scroll-depth-tracker.tsx  # Fires events at scroll milestones (25/50/75/100%)
      section-view-tracker.tsx  # Fires event when a section enters viewport
    index.ts                    # Barrel export (types, context, hooks, PageTracker)
  __tests__/
    utm.test.ts
    noop.test.ts
    posthog.test.ts
    hooks.test.tsx

apps/web/
  app/layout.tsx                # MODIFY: wrap with AnalyticsProvider
  app/providers.tsx             # CREATE: client component for providers
  app/carbon/page.tsx           # MODIFY: add CliniCarbon funnel tracking components
  .env.local                    # CREATE: PostHog env vars (gitignored)
```

---

### Task 1: Scaffold packages/analytics

**Files:**
- Create: `packages/analytics/package.json`
- Create: `packages/analytics/tsconfig.json`
- Create: `packages/analytics/tsup.config.ts`
- Create: `packages/analytics/vitest.config.ts`

- [ ] **Step 1: Create package.json**

```json
{
  "name": "@lighthouse-hlth/analytics",
  "version": "0.1.0",
  "private": true,
  "description": "Vendor-agnostic analytics abstraction for Lighthouse HLTH",
  "main": "./dist/index.js",
  "module": "./dist/index.mjs",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.mjs",
      "require": "./dist/index.js"
    },
    "./adapters/posthog": {
      "types": "./dist/adapters/posthog.d.ts",
      "import": "./dist/adapters/posthog.mjs",
      "require": "./dist/adapters/posthog.js"
    },
    "./adapters/noop": {
      "types": "./dist/adapters/noop.d.ts",
      "import": "./dist/adapters/noop.mjs",
      "require": "./dist/adapters/noop.js"
    },
    "./tracking": {
      "types": "./dist/tracking/index.d.ts",
      "import": "./dist/tracking/index.mjs",
      "require": "./dist/tracking/index.js"
    }
  },
  "files": ["dist"],
  "scripts": {
    "dev": "tsup --watch",
    "build": "tsup",
    "test": "vitest run",
    "test:watch": "vitest",
    "type-check": "tsc --noEmit"
  },
  "peerDependencies": {
    "react": "^18.0.0",
    "next": "^14.0.0 || ^15.0.0"
  },
  "devDependencies": {
    "@testing-library/react": "^14.2.0",
    "@types/react": "^18.2.48",
    "jsdom": "^24.0.0",
    "posthog-js": "^1.200.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "tsup": "^8.0.1",
    "typescript": "^5.3.3",
    "vitest": "^1.2.0"
  },
  "peerDependenciesMeta": {
    "posthog-js": {
      "optional": true
    }
  }
}
```

Note: `posthog-js` is in devDependencies for testing and build, and optional peer dependency — it's only required by the PostHog adapter. The consuming app (`apps/web`) installs it as a direct dependency.

- [ ] **Step 2: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "declaration": true,
    "declarationMap": true,
    "esModuleInterop": true,
    "forceConsistentCasingInFileNames": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["src", "__tests__"],
  "exclude": ["node_modules", "dist"]
}
```

- [ ] **Step 3: Create tsup.config.ts**

```typescript
import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    'adapters/posthog': 'src/adapters/posthog.ts',
    'adapters/noop': 'src/adapters/noop.ts',
    'tracking/index': 'src/tracking/index.ts',
  },
  format: ['cjs', 'esm'],
  dts: true,
  sourcemap: true,
  clean: true,
  external: ['react', 'react-dom', 'next', 'posthog-js'],
  treeshake: true,
  splitting: false,
  minify: false,
});
```

- [ ] **Step 4: Create vitest.config.ts**

```typescript
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['__tests__/**/*.test.{ts,tsx}'],
  },
});
```

- [ ] **Step 5: Create src/ and __tests__/ directories, add placeholder index.ts**

```bash
mkdir -p packages/analytics/src/adapters packages/analytics/src/tracking packages/analytics/__tests__
echo "// @lighthouse-hlth/analytics" > packages/analytics/src/index.ts
```

- [ ] **Step 6: Install dependencies**

```bash
cd /Users/nmvinson/Projects/IndigoLabs/lighthouse_hlth/lighthouse-hlth-web
npm install
```

This resolves the workspace link so other packages can import `@lighthouse-hlth/analytics`.

- [ ] **Step 7: Verify workspace resolution**

```bash
cd /Users/nmvinson/Projects/IndigoLabs/lighthouse_hlth/lighthouse-hlth-web
npm ls @lighthouse-hlth/analytics
```

Expected: shows the local package path, no errors.

- [ ] **Step 8: Commit**

```bash
git add packages/analytics/
git commit -m "chore: scaffold packages/analytics workspace package"
```

---

### Task 2: Types and UTM Utility

**Files:**
- Create: `packages/analytics/src/types.ts`
- Create: `packages/analytics/src/utm.ts`
- Create: `packages/analytics/__tests__/utm.test.ts`

- [ ] **Step 1: Write the types**

Create `packages/analytics/src/types.ts`:

```typescript
export interface AnalyticsConfig {
  apiKey: string;
  apiHost?: string;
  sessionReplay?: boolean;
  heatmaps?: boolean;
  debug?: boolean;
}

export interface AnalyticsAdapter {
  init(config: AnalyticsConfig): void;
  identify(userId: string, traits?: Record<string, unknown>): void;
  track(event: string, properties?: Record<string, unknown>): void;
  page(name?: string, properties?: Record<string, unknown>): void;
  getFeatureFlag(key: string): boolean | string | undefined;
  reset(): void;
}
```

- [ ] **Step 2: Write failing UTM tests**

Create `packages/analytics/__tests__/utm.test.ts`:

```typescript
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { captureUtmParams, getUtmParams } from '../src/utm';

describe('UTM utilities', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('extracts UTM params from a URL search string', () => {
    captureUtmParams('?utm_source=linkedin&utm_medium=dm&utm_campaign=clinicarbon');
    const params = getUtmParams();
    expect(params).toEqual({
      utm_source: 'linkedin',
      utm_medium: 'dm',
      utm_campaign: 'clinicarbon',
    });
  });

  it('ignores non-UTM params', () => {
    captureUtmParams('?utm_source=linkedin&ref=homepage&foo=bar');
    const params = getUtmParams();
    expect(params).toEqual({ utm_source: 'linkedin' });
  });

  it('returns empty object when no UTM params present', () => {
    captureUtmParams('?page=1&sort=date');
    const params = getUtmParams();
    expect(params).toEqual({});
  });

  it('does not overwrite existing UTM params on subsequent calls', () => {
    captureUtmParams('?utm_source=linkedin&utm_medium=dm');
    captureUtmParams('?utm_source=google&utm_medium=cpc');
    const params = getUtmParams();
    expect(params).toEqual({
      utm_source: 'linkedin',
      utm_medium: 'dm',
    });
  });

  it('handles empty search string', () => {
    captureUtmParams('');
    const params = getUtmParams();
    expect(params).toEqual({});
  });
});
```

- [ ] **Step 3: Run tests to verify they fail**

```bash
cd /Users/nmvinson/Projects/IndigoLabs/lighthouse_hlth/lighthouse-hlth-web/packages/analytics
npx vitest run
```

Expected: FAIL — `captureUtmParams` and `getUtmParams` not found.

- [ ] **Step 4: Implement UTM utility**

Create `packages/analytics/src/utm.ts`:

```typescript
const STORAGE_KEY = '__lh_utm';
const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'] as const;

export type UtmParams = Partial<Record<(typeof UTM_KEYS)[number], string>>;

export function captureUtmParams(search: string): void {
  if (typeof sessionStorage === 'undefined') return;
  if (sessionStorage.getItem(STORAGE_KEY)) return;

  const url = new URLSearchParams(search);
  const params: UtmParams = {};

  for (const key of UTM_KEYS) {
    const value = url.get(key);
    if (value) params[key] = value;
  }

  if (Object.keys(params).length > 0) {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(params));
  }
}

export function getUtmParams(): UtmParams {
  if (typeof sessionStorage === 'undefined') return {};
  const stored = sessionStorage.getItem(STORAGE_KEY);
  if (!stored) return {};
  return JSON.parse(stored) as UtmParams;
}
```

- [ ] **Step 5: Run tests to verify they pass**

```bash
cd /Users/nmvinson/Projects/IndigoLabs/lighthouse_hlth/lighthouse-hlth-web/packages/analytics
npx vitest run
```

Expected: 5 tests PASS.

- [ ] **Step 6: Commit**

```bash
git add packages/analytics/src/types.ts packages/analytics/src/utm.ts packages/analytics/__tests__/utm.test.ts
git commit -m "feat(analytics): add AnalyticsAdapter interface and UTM extraction utility"
```

---

### Task 3: Noop Adapter

**Files:**
- Create: `packages/analytics/src/adapters/noop.ts`
- Create: `packages/analytics/__tests__/noop.test.ts`

- [ ] **Step 1: Write failing noop adapter tests**

Create `packages/analytics/__tests__/noop.test.ts`:

```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NoopAdapter } from '../src/adapters/noop';

describe('NoopAdapter', () => {
  let adapter: NoopAdapter;

  beforeEach(() => {
    adapter = new NoopAdapter();
    vi.spyOn(console, 'debug').mockImplementation(() => {});
  });

  it('logs init call', () => {
    adapter.init({ apiKey: 'test' });
    expect(console.debug).toHaveBeenCalledWith('[analytics] init', { apiKey: 'test' });
  });

  it('logs track calls with event name and properties', () => {
    adapter.init({ apiKey: 'test' });
    adapter.track('cta_click', { source: 'hero' });
    expect(console.debug).toHaveBeenCalledWith('[analytics] track: cta_click', { source: 'hero' });
  });

  it('logs page calls', () => {
    adapter.init({ apiKey: 'test' });
    adapter.page('/carbon', { utm_source: 'linkedin' });
    expect(console.debug).toHaveBeenCalledWith('[analytics] page: /carbon', { utm_source: 'linkedin' });
  });

  it('logs identify calls', () => {
    adapter.init({ apiKey: 'test' });
    adapter.identify('user-123', { email: 'test@example.com' });
    expect(console.debug).toHaveBeenCalledWith('[analytics] identify: user-123', { email: 'test@example.com' });
  });

  it('returns undefined for feature flags', () => {
    adapter.init({ apiKey: 'test' });
    expect(adapter.getFeatureFlag('test-flag')).toBeUndefined();
  });

  it('logs reset calls', () => {
    adapter.init({ apiKey: 'test' });
    adapter.reset();
    expect(console.debug).toHaveBeenCalledWith('[analytics] reset');
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd /Users/nmvinson/Projects/IndigoLabs/lighthouse_hlth/lighthouse-hlth-web/packages/analytics
npx vitest run __tests__/noop.test.ts
```

Expected: FAIL — `NoopAdapter` not found.

- [ ] **Step 3: Implement noop adapter**

Create `packages/analytics/src/adapters/noop.ts`:

```typescript
import type { AnalyticsAdapter, AnalyticsConfig } from '../types';

export class NoopAdapter implements AnalyticsAdapter {
  init(config: AnalyticsConfig): void {
    console.debug('[analytics] init', config);
  }

  identify(userId: string, traits?: Record<string, unknown>): void {
    console.debug(`[analytics] identify: ${userId}`, traits);
  }

  track(event: string, properties?: Record<string, unknown>): void {
    console.debug(`[analytics] track: ${event}`, properties);
  }

  page(name?: string, properties?: Record<string, unknown>): void {
    console.debug(`[analytics] page: ${name}`, properties);
  }

  getFeatureFlag(_key: string): boolean | string | undefined {
    return undefined;
  }

  reset(): void {
    console.debug('[analytics] reset');
  }
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
cd /Users/nmvinson/Projects/IndigoLabs/lighthouse_hlth/lighthouse-hlth-web/packages/analytics
npx vitest run __tests__/noop.test.ts
```

Expected: 6 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/analytics/src/adapters/noop.ts packages/analytics/__tests__/noop.test.ts
git commit -m "feat(analytics): add NoopAdapter with console.debug logging"
```

---

### Task 4: PostHog Adapter

**Files:**
- Create: `packages/analytics/src/adapters/posthog.ts`
- Create: `packages/analytics/__tests__/posthog.test.ts`

- [ ] **Step 1: Write failing PostHog adapter tests**

Create `packages/analytics/__tests__/posthog.test.ts`:

```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PostHogAdapter } from '../src/adapters/posthog';

// Mock posthog-js
vi.mock('posthog-js', () => ({
  default: {
    init: vi.fn(),
    capture: vi.fn(),
    identify: vi.fn(),
    reset: vi.fn(),
    getFeatureFlag: vi.fn(),
  },
}));

import posthog from 'posthog-js';

describe('PostHogAdapter', () => {
  let adapter: PostHogAdapter;

  beforeEach(() => {
    vi.clearAllMocks();
    adapter = new PostHogAdapter();
  });

  it('calls posthog.init with correct config', () => {
    adapter.init({
      apiKey: 'phc_test123',
      apiHost: 'https://us.i.posthog.com',
      sessionReplay: true,
      heatmaps: true,
    });

    expect(posthog.init).toHaveBeenCalledWith('phc_test123', {
      api_host: 'https://us.i.posthog.com',
      capture_pageview: false,
      capture_pageleave: true,
      disable_session_recording: false,
      enable_heatmaps: true,
    });
  });

  it('defaults session replay and heatmaps to false when not specified', () => {
    adapter.init({ apiKey: 'phc_test123' });

    expect(posthog.init).toHaveBeenCalledWith('phc_test123', {
      api_host: 'https://us.i.posthog.com',
      capture_pageview: false,
      capture_pageleave: true,
      disable_session_recording: true,
      enable_heatmaps: false,
    });
  });

  it('delegates track to posthog.capture', () => {
    adapter.init({ apiKey: 'phc_test123' });
    adapter.track('cta_click', { source: 'hero' });
    expect(posthog.capture).toHaveBeenCalledWith('cta_click', { source: 'hero' });
  });

  it('delegates page to posthog.capture with $pageview event', () => {
    adapter.init({ apiKey: 'phc_test123' });
    adapter.page('/carbon', { utm_source: 'linkedin' });
    expect(posthog.capture).toHaveBeenCalledWith('$pageview', {
      $current_url: '/carbon',
      utm_source: 'linkedin',
    });
  });

  it('delegates identify to posthog.identify', () => {
    adapter.init({ apiKey: 'phc_test123' });
    adapter.identify('user-123', { email: 'nick@lighthousehlth.com' });
    expect(posthog.identify).toHaveBeenCalledWith('user-123', { email: 'nick@lighthousehlth.com' });
  });

  it('delegates reset to posthog.reset', () => {
    adapter.init({ apiKey: 'phc_test123' });
    adapter.reset();
    expect(posthog.reset).toHaveBeenCalled();
  });

  it('delegates getFeatureFlag to posthog.getFeatureFlag', () => {
    adapter.init({ apiKey: 'phc_test123' });
    vi.mocked(posthog.getFeatureFlag).mockReturnValue(true);
    expect(adapter.getFeatureFlag('new-pricing')).toBe(true);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd /Users/nmvinson/Projects/IndigoLabs/lighthouse_hlth/lighthouse-hlth-web/packages/analytics
npx vitest run __tests__/posthog.test.ts
```

Expected: FAIL — `PostHogAdapter` not found.

- [ ] **Step 3: Implement PostHog adapter**

Create `packages/analytics/src/adapters/posthog.ts`:

```typescript
import posthog from 'posthog-js';
import type { AnalyticsAdapter, AnalyticsConfig } from '../types';

export class PostHogAdapter implements AnalyticsAdapter {
  init(config: AnalyticsConfig): void {
    posthog.init(config.apiKey, {
      api_host: config.apiHost ?? 'https://us.i.posthog.com',
      capture_pageview: false,
      capture_pageleave: true,
      disable_session_recording: !(config.sessionReplay ?? false),
      enable_heatmaps: config.heatmaps ?? false,
    });
  }

  identify(userId: string, traits?: Record<string, unknown>): void {
    posthog.identify(userId, traits);
  }

  track(event: string, properties?: Record<string, unknown>): void {
    posthog.capture(event, properties);
  }

  page(name?: string, properties?: Record<string, unknown>): void {
    posthog.capture('$pageview', {
      $current_url: name,
      ...properties,
    });
  }

  getFeatureFlag(key: string): boolean | string | undefined {
    return posthog.getFeatureFlag(key) ?? undefined;
  }

  reset(): void {
    posthog.reset();
  }
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
cd /Users/nmvinson/Projects/IndigoLabs/lighthouse_hlth/lighthouse-hlth-web/packages/analytics
npx vitest run __tests__/posthog.test.ts
```

Expected: 7 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/analytics/src/adapters/posthog.ts packages/analytics/__tests__/posthog.test.ts
git commit -m "feat(analytics): add PostHog adapter wrapping posthog-js"
```

---

### Task 5: React Context, Provider, and Hooks

**Files:**
- Create: `packages/analytics/src/context.tsx`
- Create: `packages/analytics/src/hooks.ts`
- Create: `packages/analytics/__tests__/hooks.test.tsx`

- [ ] **Step 1: Write failing hooks tests**

Create `packages/analytics/__tests__/hooks.test.tsx`:

```tsx
import { describe, it, expect, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import React from 'react';
import { useAnalytics, useFeatureFlag } from '../src/hooks';
import { AnalyticsContext } from '../src/context';
import type { AnalyticsAdapter } from '../src/types';

const mockAdapter: AnalyticsAdapter = {
  init: vi.fn(),
  identify: vi.fn(),
  track: vi.fn(),
  page: vi.fn(),
  getFeatureFlag: vi.fn().mockReturnValue(true),
  reset: vi.fn(),
};

function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <AnalyticsContext.Provider value={mockAdapter}>
      {children}
    </AnalyticsContext.Provider>
  );
}

describe('useAnalytics', () => {
  it('throws when used outside AnalyticsProvider', () => {
    expect(() => {
      renderHook(() => useAnalytics());
    }).toThrow('useAnalytics must be used within an AnalyticsProvider');
  });

  it('returns adapter methods when inside provider', () => {
    const { result } = renderHook(() => useAnalytics(), { wrapper });
    expect(result.current.track).toBeDefined();
    expect(result.current.identify).toBeDefined();
    expect(result.current.page).toBeDefined();
    expect(result.current.reset).toBeDefined();
  });

  it('delegates track to the adapter', () => {
    const { result } = renderHook(() => useAnalytics(), { wrapper });
    result.current.track('cta_click', { source: 'hero' });
    expect(mockAdapter.track).toHaveBeenCalledWith('cta_click', { source: 'hero' });
  });
});

describe('useFeatureFlag', () => {
  it('throws when used outside AnalyticsProvider', () => {
    expect(() => {
      renderHook(() => useFeatureFlag('test'));
    }).toThrow('useAnalytics must be used within an AnalyticsProvider');
  });

  it('returns flag value from adapter', () => {
    const { result } = renderHook(() => useFeatureFlag('test-flag'), { wrapper });
    expect(result.current).toBe(true);
    expect(mockAdapter.getFeatureFlag).toHaveBeenCalledWith('test-flag');
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd /Users/nmvinson/Projects/IndigoLabs/lighthouse_hlth/lighthouse-hlth-web/packages/analytics
npx vitest run __tests__/hooks.test.tsx
```

Expected: FAIL — modules not found.

- [ ] **Step 3: Implement context**

Create `packages/analytics/src/context.tsx`:

```tsx
'use client';

import { createContext, useEffect } from 'react';
import type { AnalyticsAdapter, AnalyticsConfig } from './types';
import { captureUtmParams } from './utm';

export const AnalyticsContext = createContext<AnalyticsAdapter | null>(null);

interface AnalyticsProviderProps {
  adapter: AnalyticsAdapter;
  config: AnalyticsConfig;
  children: React.ReactNode;
}

export function AnalyticsProvider({ adapter, config, children }: AnalyticsProviderProps) {
  useEffect(() => {
    adapter.init(config);
    captureUtmParams(window.location.search);
  }, [adapter, config]);

  return (
    <AnalyticsContext.Provider value={adapter}>
      {children}
    </AnalyticsContext.Provider>
  );
}
```

- [ ] **Step 4: Implement hooks**

Create `packages/analytics/src/hooks.ts`:

```typescript
'use client';

import { useContext } from 'react';
import { AnalyticsContext } from './context';
import type { AnalyticsAdapter } from './types';

export function useAnalytics(): AnalyticsAdapter {
  const adapter = useContext(AnalyticsContext);
  if (!adapter) {
    throw new Error('useAnalytics must be used within an AnalyticsProvider');
  }
  return adapter;
}

export function useFeatureFlag(key: string): boolean | string | undefined {
  const adapter = useAnalytics();
  return adapter.getFeatureFlag(key);
}
```

- [ ] **Step 5: Run tests to verify they pass**

```bash
cd /Users/nmvinson/Projects/IndigoLabs/lighthouse_hlth/lighthouse-hlth-web/packages/analytics
npx vitest run __tests__/hooks.test.tsx
```

Expected: 5 tests PASS.

- [ ] **Step 6: Commit**

```bash
git add packages/analytics/src/context.tsx packages/analytics/src/hooks.ts packages/analytics/__tests__/hooks.test.tsx
git commit -m "feat(analytics): add AnalyticsProvider context and useAnalytics/useFeatureFlag hooks"
```

---

### Task 6: PageTracker and Tracking Components

**Files:**
- Create: `packages/analytics/src/page-tracker.tsx`
- Create: `packages/analytics/src/tracking/scroll-depth-tracker.tsx`
- Create: `packages/analytics/src/tracking/section-view-tracker.tsx`
- Create: `packages/analytics/src/tracking/index.ts`

- [ ] **Step 1: Implement PageTracker**

Create `packages/analytics/src/page-tracker.tsx`:

```tsx
'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { useAnalytics } from './hooks';
import { getUtmParams } from './utm';

export function PageTracker() {
  const pathname = usePathname();
  const { page } = useAnalytics();
  const lastPathRef = useRef<string>('');

  useEffect(() => {
    if (pathname === lastPathRef.current) return;
    lastPathRef.current = pathname;

    page(pathname, {
      title: document.title,
      ...getUtmParams(),
    });
  }, [pathname, page]);

  return null;
}
```

- [ ] **Step 2: Implement ScrollDepthTracker**

Create `packages/analytics/src/tracking/scroll-depth-tracker.tsx`:

```tsx
'use client';

import { useEffect, useRef } from 'react';
import { useAnalytics } from '../hooks';

interface ScrollDepthTrackerProps {
  thresholds?: number[];
  eventName: string;
}

export function ScrollDepthTracker({
  thresholds = [25, 50, 75, 100],
  eventName,
}: ScrollDepthTrackerProps) {
  const { track } = useAnalytics();
  const firedRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    function handleScroll() {
      const scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (scrollHeight <= 0) return;

      const percent = Math.round((window.scrollY / scrollHeight) * 100);

      for (const threshold of thresholds) {
        if (percent >= threshold && !firedRef.current.has(threshold)) {
          firedRef.current.add(threshold);
          track(eventName, { depth: threshold });
        }
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [thresholds, eventName, track]);

  return null;
}
```

- [ ] **Step 3: Implement SectionViewTracker**

Create `packages/analytics/src/tracking/section-view-tracker.tsx`:

```tsx
'use client';

import { useEffect, useRef } from 'react';
import { useAnalytics } from '../hooks';

interface SectionViewTrackerProps {
  sectionId: string;
  eventName: string;
  properties?: Record<string, unknown>;
  threshold?: number;
}

export function SectionViewTracker({
  sectionId,
  eventName,
  properties,
  threshold = 0.5,
}: SectionViewTrackerProps) {
  const { track } = useAnalytics();
  const firedRef = useRef(false);

  useEffect(() => {
    const element = document.getElementById(sectionId);
    if (!element || firedRef.current) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !firedRef.current) {
          firedRef.current = true;
          track(eventName, { source_section: sectionId, ...properties });
          observer.disconnect();
        }
      },
      { threshold },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [sectionId, eventName, properties, threshold, track]);

  return null;
}
```

- [ ] **Step 4: Create tracking barrel export**

Create `packages/analytics/src/tracking/index.ts`:

```typescript
export { ScrollDepthTracker } from './scroll-depth-tracker';
export { SectionViewTracker } from './section-view-tracker';
```

- [ ] **Step 5: Commit**

```bash
git add packages/analytics/src/page-tracker.tsx packages/analytics/src/tracking/
git commit -m "feat(analytics): add PageTracker, ScrollDepthTracker, and SectionViewTracker"
```

---

### Task 7: Barrel Exports and Build Verification

**Files:**
- Modify: `packages/analytics/src/index.ts`

- [ ] **Step 1: Write the barrel export**

Replace `packages/analytics/src/index.ts` with:

```typescript
export type { AnalyticsAdapter, AnalyticsConfig } from './types';
export { AnalyticsProvider, AnalyticsContext } from './context';
export { useAnalytics, useFeatureFlag } from './hooks';
export { PageTracker } from './page-tracker';
export { captureUtmParams, getUtmParams } from './utm';
export type { UtmParams } from './utm';
```

- [ ] **Step 2: Run all tests**

```bash
cd /Users/nmvinson/Projects/IndigoLabs/lighthouse_hlth/lighthouse-hlth-web/packages/analytics
npx vitest run
```

Expected: All tests pass (utm: 5, noop: 6, posthog: 7, hooks: 5 = 23 total).

- [ ] **Step 3: Build the package**

```bash
cd /Users/nmvinson/Projects/IndigoLabs/lighthouse_hlth/lighthouse-hlth-web/packages/analytics
npx tsup
```

Expected: Builds successfully, `dist/` contains index, adapters/posthog, adapters/noop, tracking/index in both CJS and ESM formats with `.d.ts` declarations.

- [ ] **Step 4: Verify dist output**

```bash
ls -la packages/analytics/dist/
ls -la packages/analytics/dist/adapters/
ls -la packages/analytics/dist/tracking/
```

Expected: `index.js`, `index.mjs`, `index.d.ts` (and same pattern for adapters and tracking).

- [ ] **Step 5: Commit**

```bash
git add packages/analytics/src/index.ts
git commit -m "feat(analytics): complete barrel exports and verify build"
```

---

### Task 8: Wire into apps/web

**Files:**
- Create: `apps/web/app/providers.tsx`
- Modify: `apps/web/app/layout.tsx`
- Modify: `apps/web/package.json`
- Create: `apps/web/.env.local`

- [ ] **Step 1: Add dependencies to apps/web**

Add to `apps/web/package.json` dependencies:

```json
"@lighthouse-hlth/analytics": "*",
"posthog-js": "^1.200.0"
```

Then install:

```bash
cd /Users/nmvinson/Projects/IndigoLabs/lighthouse_hlth/lighthouse-hlth-web
npm install
```

- [ ] **Step 2: Create .env.local**

Create `apps/web/.env.local`:

```
NEXT_PUBLIC_POSTHOG_KEY=
NEXT_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com
```

The key is left blank intentionally — you'll fill it after creating a PostHog project. The app works without it (noop adapter in dev).

- [ ] **Step 3: Add .env.local to .gitignore if not already present**

Check `apps/web/.gitignore` (or root `.gitignore`). If `.env.local` is not listed, add it. Next.js default `.gitignore` includes it, but verify.

- [ ] **Step 4: Create providers.tsx (client component)**

Create `apps/web/app/providers.tsx`:

```tsx
'use client';

import { useMemo } from 'react';
import { AnalyticsProvider, type AnalyticsConfig } from '@lighthouse-hlth/analytics';
import { PageTracker } from '@lighthouse-hlth/analytics';
import { PostHogAdapter } from '@lighthouse-hlth/analytics/adapters/posthog';
import { NoopAdapter } from '@lighthouse-hlth/analytics/adapters/noop';

const isProduction = process.env.NODE_ENV === 'production';
const posthogKey = process.env.NEXT_PUBLIC_POSTHOG_KEY;

export function Providers({ children }: { children: React.ReactNode }) {
  const adapter = useMemo(
    () => (isProduction && posthogKey ? new PostHogAdapter() : new NoopAdapter()),
    [],
  );

  const config = useMemo<AnalyticsConfig>(
    () => ({
      apiKey: posthogKey ?? '',
      apiHost: process.env.NEXT_PUBLIC_POSTHOG_HOST ?? 'https://us.i.posthog.com',
      sessionReplay: isProduction,
      heatmaps: isProduction,
    }),
    [],
  );

  return (
    <AnalyticsProvider adapter={adapter} config={config}>
      <PageTracker />
      {children}
    </AnalyticsProvider>
  );
}
```

- [ ] **Step 5: Modify layout.tsx to use Providers**

In `apps/web/app/layout.tsx`, add the import and wrap the body content:

Add import at top:
```typescript
import { Providers } from './providers';
```

Wrap the body children — change from:

```tsx
<body className="flex min-h-screen flex-col">
  <Nav />
  <main className="flex-1">{children}</main>
  <Footer />
</body>
```

To:

```tsx
<body className="flex min-h-screen flex-col">
  <Providers>
    <Nav />
    <main className="flex-1">{children}</main>
    <Footer />
  </Providers>
</body>
```

- [ ] **Step 6: Verify dev server starts**

```bash
cd /Users/nmvinson/Projects/IndigoLabs/lighthouse_hlth/lighthouse-hlth-web
npm run dev
```

Expected: Dev server starts without errors. Opening browser shows `[analytics] init` and `[analytics] page: /` in console (noop adapter logging).

- [ ] **Step 7: Commit**

```bash
git add apps/web/app/providers.tsx apps/web/app/layout.tsx apps/web/package.json apps/web/.env.local
git commit -m "feat: wire analytics provider into apps/web with PostHog + noop adapter"
```

---

### Task 9: Instrument /carbon Page with CliniCarbon Funnel Events

**Files:**
- Modify: `apps/web/app/carbon/page.tsx`
- Create: `apps/web/app/carbon/carbon-tracking.tsx`

- [ ] **Step 1: Create CliniCarbon tracking client component**

Create `apps/web/app/carbon/carbon-tracking.tsx`:

```tsx
'use client';

import { useAnalytics } from '@lighthouse-hlth/analytics';
import { ScrollDepthTracker, SectionViewTracker } from '@lighthouse-hlth/analytics/tracking';

interface PurchaseButtonProps {
  href: string;
  plan: string;
  price: string;
  className: string;
  children: React.ReactNode;
}

export function CarbonPageTracking() {
  return (
    <>
      <ScrollDepthTracker eventName="clinicarbon_scroll_depth" />
      <SectionViewTracker
        sectionId="pricing"
        eventName="clinicarbon_pricing_view"
      />
    </>
  );
}

export function PurchaseButton({ href, plan, price, className, children }: PurchaseButtonProps) {
  const { track } = useAnalytics();

  return (
    <a
      href={href}
      className={`lemonsqueezy-button ${className}`}
      onClick={() => {
        track('clinicarbon_purchase_click', { plan, price });
      }}
    >
      {children}
    </a>
  );
}

export function SampleClickButton({
  sampleType,
  className,
  children,
}: {
  sampleType: string;
  className: string;
  children: React.ReactNode;
}) {
  const { track } = useAnalytics();

  return (
    <button
      className={className}
      onClick={() => track('clinicarbon_sample_click', { sample_type: sampleType })}
    >
      {children}
    </button>
  );
}
```

- [ ] **Step 2: Modify carbon/page.tsx — add tracking components**

Add import at top of `apps/web/app/carbon/page.tsx`:

```typescript
import { CarbonPageTracking, PurchaseButton } from './carbon-tracking';
```

Add `<CarbonPageTracking />` right after the opening `<>` fragment (before the Lemon Squeezy script tag):

```tsx
export default function CarbonPage() {
  return (
    <>
      <CarbonPageTracking />
      {/* Lemon Squeezy overlay checkout */}
      <script src="https://assets.lemonsqueezy.com/lemon.js" defer />
      ...
```

- [ ] **Step 3: Replace hero CTA links with PurchaseButton**

In the Hero section, replace the first `<a>` tag:

From:
```tsx
<a
  href={LS_INDIVIDUAL_URL}
  className="lemonsqueezy-button inline-flex h-12 items-center justify-center rounded-md bg-white px-8 text-sm font-semibold text-navy transition-colors hover:bg-gray-100"
>
  Get the 2026 Reference — $750/year
</a>
```

To:
```tsx
<PurchaseButton
  href={LS_INDIVIDUAL_URL}
  plan="individual"
  price="750"
  className="inline-flex h-12 items-center justify-center rounded-md bg-white px-8 text-sm font-semibold text-navy transition-colors hover:bg-gray-100"
>
  Get the 2026 Reference — $750/year
</PurchaseButton>
```

- [ ] **Step 4: Replace pricing section CTA links with PurchaseButton**

In the Pricing section, replace both `<a>` tags for Individual and Team:

Individual (around line 272):
```tsx
<PurchaseButton
  href={LS_INDIVIDUAL_URL}
  plan="individual"
  price="750"
  className="mt-8 block rounded-md bg-navy px-6 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-navy/90"
>
  Get Started →
</PurchaseButton>
```

Team (around line 300):
```tsx
<PurchaseButton
  href={LS_TEAM_URL}
  plan="team"
  price="2500"
  className="mt-8 block rounded-md bg-primary px-6 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-primary-soft"
>
  Get Started →
</PurchaseButton>
```

- [ ] **Step 5: Replace final CTA link with PurchaseButton**

In the Final CTA section (around line 339):

```tsx
<PurchaseButton
  href={LS_INDIVIDUAL_URL}
  plan="individual"
  price="750"
  className="inline-flex h-12 items-center justify-center rounded-md bg-white px-8 text-sm font-semibold text-navy transition-colors hover:bg-gray-100"
>
  Get the 2026 Reference →
</PurchaseButton>
```

- [ ] **Step 6: Verify dev server and check console output**

```bash
cd /Users/nmvinson/Projects/IndigoLabs/lighthouse_hlth/lighthouse-hlth-web
npm run dev
```

Navigate to `http://localhost:3000/carbon` in browser. Open dev tools console. Expected:

```
[analytics] page: /carbon { title: "CliniCarbon — Healthcare Emission Factor Reference | Lighthouse HLTH" }
```

Scroll to 25% of page:
```
[analytics] track: clinicarbon_scroll_depth { depth: 25 }
```

Scroll to pricing section:
```
[analytics] track: clinicarbon_pricing_view { source_section: "pricing" }
```

Click a purchase button:
```
[analytics] track: clinicarbon_purchase_click { plan: "individual", price: "750" }
```

- [ ] **Step 7: Run full build to verify Vercel compatibility**

```bash
cd /Users/nmvinson/Projects/IndigoLabs/lighthouse_hlth/lighthouse-hlth-web
npm run build
```

Expected: Build succeeds with no errors.

- [ ] **Step 8: Commit**

```bash
git add apps/web/app/carbon/carbon-tracking.tsx apps/web/app/carbon/page.tsx
git commit -m "feat: instrument CliniCarbon page with funnel tracking events"
```

---

## Post-Implementation

After all tasks complete:

1. **Create PostHog project** at https://app.posthog.com — sign up, create a project named "Lighthouse HLTH", copy the API key
2. **Set Vercel env var** — add `NEXT_PUBLIC_POSTHOG_KEY` to the Vercel project settings (Production environment only)
3. **Deploy** — next Vercel deploy picks up the env var automatically
4. **Verify in PostHog dashboard** — visit lighthousehlth.com, confirm events appear in Live Events view
5. **Set up CliniCarbon funnel** in PostHog — create a funnel insight: `clinicarbon_page_view` → `clinicarbon_scroll_depth (depth=75)` → `clinicarbon_pricing_view` → `clinicarbon_purchase_click`
6. **UTM-tag outbound links** — update LinkedIn DM templates, email signatures, and any links shared with Paul McRae to include `?utm_source=linkedin&utm_medium=dm&utm_campaign=clinicarbon` (or appropriate values)
