import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PostHogAdapter } from '../src/adapters/posthog';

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
