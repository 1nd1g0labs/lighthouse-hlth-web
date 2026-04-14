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
