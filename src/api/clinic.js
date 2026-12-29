import { adminRequest, clean, seg, toSnake } from './client';

/**
 * What a signed-in clinic account can do, for its own places only. The edit calls take the same
 * arguments and return the same refreshed clinic as api.admin.places, so the admin editors work on them.
 * Uses the same session token as the admin calls: a 401 ends the session.
 */
export const clinic = {
  places: ({ limit, offset } = {}) => adminRequest('GET', '/clinic/places', { query: { limit, offset } }),

  get: (placeId) => adminRequest('GET', `/clinic/places/${seg(placeId)}`),

  update: (placeId, patch) => adminRequest('PATCH', `/clinic/places/${seg(placeId)}`, { body: patch }),

  setHours: (placeId, periods) =>
    adminRequest('PUT', `/clinic/places/${seg(placeId)}/hours`, { body: { periods } }),

  setDisplay: (placeId, patch) =>
    adminRequest('PATCH', `/clinic/places/${seg(placeId)}/display`, { body: patch }),

  linkDermatologist: (placeId, { name, npi }) =>
    adminRequest('POST', `/clinic/places/${seg(placeId)}/dermatologists`, { body: clean({ name, npi }) }),

  unlinkDermatologist: (placeId, { npi, linkId }) =>
    adminRequest('DELETE', `/clinic/places/${seg(placeId)}/dermatologists`, { body: clean({ npi, linkId }) }),

  unhideDermatologist: (placeId, npi) =>
    adminRequest('POST', `/clinic/places/${seg(placeId)}/dermatologists/unhide`, { body: { npi } }),

  /** Read only. Same filters as api.admin.bookings.list. */
  bookings: ({ status, query, placeId, sort, limit, offset } = {}) =>
    adminRequest('GET', '/clinic/bookings', { query: toSnake({ status, query, placeId, sort, limit, offset }) }),

  /** filters: { clinicId, location, interactionType, dateFrom, dateTo }. clinicId is needed with several clinics. */
  referralSummary: (filters = {}) => adminRequest('GET', '/clinic/referrals/summary', { query: toSnake(filters) }),
  referralLog: (filters = {}) => adminRequest('GET', '/clinic/referrals/log', { query: toSnake(filters) }),

  media: {
    list: (placeId, { limit, offset } = {}) =>
      adminRequest('GET', `/clinic/places/${seg(placeId)}/media`, { query: { limit, offset } }),

    upload: (placeId, file) => {
      const form = new FormData();
      form.append('file', file);
      return adminRequest('POST', `/clinic/places/${seg(placeId)}/media`, { body: form });
    },

    remove: (id) => adminRequest('DELETE', `/clinic/media/${seg(id)}`),
  },
};
