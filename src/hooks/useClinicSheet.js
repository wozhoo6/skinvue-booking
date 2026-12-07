import { api } from '../api';
import { useAsyncData } from './useAsyncData';

// The sheet counts a clinic's requests by status, so it needs all of them.
const ALL_REQUESTS = 1000;

/**
 * What the admin clinic sheet shows: the clinic and its booking requests.
 * `clinic` is undefined while loading and null when it isn't in the directory or failed to load.
 */
export function useClinicSheet(clinicId) {
  const { data, error, loading } = useAsyncData(
    () =>
      Promise.all([
        api.admin.places.get(clinicId),
        api.admin.bookings.list({ placeId: clinicId, limit: ALL_REQUESTS }),
      ]),
    [clinicId]
  );
  return {
    clinic: loading ? undefined : data?.[0] || null,
    own: data?.[1] ?? null,
    error: error ? error.message || 'Couldn’t load this clinic.' : null,
  };
}
