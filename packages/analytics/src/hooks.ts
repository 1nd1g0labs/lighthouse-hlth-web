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
