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
