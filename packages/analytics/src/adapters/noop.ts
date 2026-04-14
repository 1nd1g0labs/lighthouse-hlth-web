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
