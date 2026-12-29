import { adminRequest, clean, seg } from '../client';

export const adminPlaces = {
  list: ({ search, limit, offset, missing } = {}) =>
    adminRequest('GET', '/admin/places', { query: { search, limit, offset, missing } }),

  get: (placeId) => adminRequest('GET', `/admin/places/${seg(placeId)}`),

  /** Only the keys present change; null or '' clears a value. */
  update: (placeId, patch) => adminRequest('PATCH', `/admin/places/${seg(placeId)}`, { body: patch }),

  /** periods: [{ day_of_week (0 = Sunday), open_time, close_time }]; [] removes the custom hours. */
  setHours: (placeId, periods) =>
    adminRequest('PUT', `/admin/places/${seg(placeId)}/hours`, { body: { periods } }),

  /** Chooses what visitors see. true = the custom value; doctors takes 'google' | 'custom' | 'both'. */
  setDisplay: (placeId, patch) =>
    adminRequest('PATCH', `/admin/places/${seg(placeId)}/display`, { body: patch }),

  setDisabled: (placeId, disabled) =>
    adminRequest('PUT', `/admin/places/${seg(placeId)}/disabled`, { body: { disabled } }),

  linkDermatologist: (placeId, { name, npi }) =>
    adminRequest('POST', `/admin/places/${seg(placeId)}/dermatologists`, { body: clean({ name, npi }) }),

  /** Pass linkId to remove a manual doctor, or npi to hide a scraped one. */
  unlinkDermatologist: (placeId, { npi, linkId }) =>
    adminRequest('DELETE', `/admin/places/${seg(placeId)}/dermatologists`, { body: clean({ npi, linkId }) }),

  unhideDermatologist: (placeId, npi) =>
    adminRequest('POST', `/admin/places/${seg(placeId)}/dermatologists/unhide`, { body: { npi } }),

  setPriority: ({ addressId, priorityRank, note }) =>
    adminRequest('PUT', '/admin/priority', { body: clean({ addressId, priorityRank, note }) }),

  clearPriority: (addressId) =>
    adminRequest('DELETE', '/admin/priority', { body: { address_id: addressId } }),
};
