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
