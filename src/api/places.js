import { request, apiUrl, clean, seg, toSnake } from './client';

export const places = {
  nearby: ({ lat, lng, radiusKm, limit, offset }) =>
    request('GET', '/places/nearby', { query: toSnake({ lat, lng, radiusKm, limit, offset }) }),

  search: ({ location, limit, offset }) =>
    request('GET', '/places/search', { query: { location, limit, offset } }),

  /** One clinic, or null when it is unknown or closed. */
  async get(placeId) {
    try {
      return await request('GET', `/places/${seg(placeId)}`);
    } catch (error) {
      if (error?.status === 404) return null;
      throw error;
    }
  },

  /** An <a href> URL: the API logs the click, then redirects to the clinic's website or booking page. */
  redirectUrl(placeId, { type, referralId, sessionId, screeningId, searchLocation }) {
    const params = new URLSearchParams(
      Object.entries(clean({ type, referralId, sessionId, screeningId, searchLocation }))
    );
    return `${apiUrl(`/places/${seg(placeId)}/redirect`)}?${params}`;
  },
};
