import { useAsyncData } from './useAsyncData';
import { EMPTY_FILTERS } from '../utils/referralReport';
import { loadFullSummary } from './useReferralSummary';

/** Clinics that have received referrals, as { id, name } options for the report filters. */
export function useReferredClinics() {
  const { data, reload } = useAsyncData(async () => {
    const summary = await loadFullSummary(EMPTY_FILTERS);
    return (summary?.by_clinic || [])
      .map((c) => ({ id: c.clinic_id, name: c.clinic_name || c.clinic_id }))
      .sort((a, b) => a.name.localeCompare(b.name));
  });
  return { clinics: data || [], reload };
}
