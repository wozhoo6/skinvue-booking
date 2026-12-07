import { api } from '../api';
import { useAsyncData } from './useAsyncData';

/** How many clinics are in the directory, or null while loading or on error. */
export function useAdminClinicCount() {
  const { data } = useAsyncData(() => api.admin.places.list({ limit: 1 }).then((res) => res?.total ?? 0));
  return data ?? null;
}
