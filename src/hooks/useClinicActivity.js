import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useRequestGuard } from './useRequestGuard';

export const ACTIVITY_PAGE_SIZE = 50;
const EMPTY = { dateFrom: '', dateTo: '', interactionType: '' };

/**
 * Visitor activity for one clinic: totals (summary) and the newest events (log), with a date and event type filter.
 * Typing in the filters changes `filters`; apply() loads them. loadMore() adds the next page of events.
 */
export function useClinicActivity(placeId) {
  const guard = useRequestGuard();
  const [filters, setFilters] = useState(EMPTY);
  const [applied, setApplied] = useState(EMPTY);
  const [summary, setSummary] = useState(null);
  const [log, setLog] = useState({ total: 0, interactions: [] });
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const id = guard.next();
    setLoading(true);
    setError(null);
    const options = { ...applied, clinicId: placeId };
    Promise.all([api.clinic.referralSummary(options), api.clinic.referralLog({ ...options, limit: ACTIVITY_PAGE_SIZE })])
      .then(([sum, events]) => {
        if (!guard.isCurrent(id)) return;
        setSummary(sum);
        setLog({ total: events?.total || 0, interactions: events?.interactions || [] });
      })
      .catch((err) => guard.isCurrent(id) && setError(err?.message || 'Couldn’t load the activity.'))
      .finally(() => guard.isCurrent(id) && setLoading(false));
  }, [guard, applied, placeId]);

  const setFilter = useCallback((key, value) => setFilters((f) => ({ ...f, [key]: value })), []);
  const apply = useCallback(() => setApplied(filters), [filters]);
  const clear = useCallback(() => {
    setFilters(EMPTY);
    setApplied(EMPTY);
  }, []);

  const loadMore = useCallback(async () => {
    setLoadingMore(true);
    try {
      const more = await api.clinic.referralLog({
        ...applied,
        clinicId: placeId,
        limit: ACTIVITY_PAGE_SIZE,
        offset: log.interactions.length,
      });
      setLog((l) => ({ total: more?.total ?? l.total, interactions: [...l.interactions, ...(more?.interactions || [])] }));
    } catch (err) {
      setError(err?.message || 'Couldn’t load more events.');
    } finally {
      setLoadingMore(false);
    }
  }, [applied, placeId, log.interactions.length]);

  return { filters, setFilter, apply, clear, summary, log, loading, loadingMore, error, loadMore };
}
