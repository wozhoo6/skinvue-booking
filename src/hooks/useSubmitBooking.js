import { useCallback, useState } from 'react';
import { api } from '../api';
import { getReferralId, getOrCreateSessionId, getSearchLocation } from '../utils/referralTracking';

/**
 * Sends the Book Appointment form, adding the visit's referral context.
 * submit() never throws: it resolves to true or false and reports failures through `error`.
 */
export function useSubmitBooking() {
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const submit = useCallback(async (form) => {
    setSubmitting(true);
    setError(null);
    try {
      const data = await api.bookings.submit({
        ...form,
        referralId: getReferralId(),
        sessionId: getOrCreateSessionId(),
        searchLocation: getSearchLocation(),
      });
      setResult(data);
      return true;
    } catch (err) {
      setError(err);
      return false;
    } finally {
      setSubmitting(false);
    }
  }, []);

  return { submit, submitting, result, error };
}
