import { api } from '../api';
import { useAsyncData } from './useAsyncData';

/** One clinic's details. `notFound` means unknown or closed; `error` is any other failure. */
export function useClinic(clinicId) {
  const { data, error, loading } = useAsyncData(() => api.places.get(clinicId), [clinicId]);
  return {
    clinic: data || null,
    loading,
    error,
    notFound: !loading && !error && data === null,
  };
}
