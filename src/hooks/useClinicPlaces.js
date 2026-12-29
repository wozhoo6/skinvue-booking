import { api } from '../api';
import { useAsyncData } from './useAsyncData';

/** The clinics linked to the signed-in clinic account: { data: { places, total }, loading, error }. */
export function useClinicPlaces() {
  return useAsyncData(() => api.clinic.places({ limit: 100 }));
}
