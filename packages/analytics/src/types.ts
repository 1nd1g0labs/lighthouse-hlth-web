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
