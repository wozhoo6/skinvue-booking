import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('proxy mode (VITE_API_URL=/)', () => {
  it('calls the same origin, so the dev server or host can forward the request', async () => {
    vi.stubEnv('VITE_API_URL', '/');
    const fetchMock = vi.fn(() => Promise.resolve({ ok: true, status: 200, text: () => Promise.resolve('{}') }));
    vi.stubGlobal('fetch', fetchMock);
    const { api, apiUrl } = await import('./index');

    await api.places.search({ location: '77450' });
    expect(fetchMock.mock.calls[0][0]).toBe('/api/v1/places/search?location=77450');
    expect(apiUrl('/places/p1/redirect')).toBe('/api/v1/places/p1/redirect');
  });

  it('still reports a missing VITE_API_URL', async () => {
    vi.stubEnv('VITE_API_URL', '');
    const { request } = await import('./index');
    await expect(request('GET', '/places/search')).rejects.toThrow('not configured');
  });
});
