import { describe, it, expect, beforeEach } from 'vitest';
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
