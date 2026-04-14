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
