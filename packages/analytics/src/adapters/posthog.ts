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
