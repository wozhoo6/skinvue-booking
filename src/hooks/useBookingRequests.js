import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useRequestGuard } from './useRequestGuard';

export const REQUEST_PAGE_SIZE = 50;

/**
 * One page of booking requests, filtered and sorted by the server. `area` 'clinic' reads the signed-in clinic's own
 * requests (api.clinic.bookings, read only), optionally for one `placeId`.
 * `counts` is per status for the current search (not the selected tab), so every tab keeps its number.
 * changeStatus updates the row at once, saves it, then reloads so the counts and sort order are right.
 */
export function useBookingRequests({
  status = '',
  query = '',
  sort = 'newest',
  page = 0,
  pageSize = REQUEST_PAGE_SIZE,
  area = 'admin',
  placeId = '',
} = {}) {
  const guard = useRequestGuard();
  const [data, setData] = useState({ requests: [], total: 0, counts: {} });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tick, setTick] = useState(0);

  const reload = useCallback(() => setTick((n) => n + 1), []);

  useEffect(() => {
    const id = guard.next();
    setLoading(true);
    setError(null);
    const list = area === 'clinic' ? api.clinic.bookings : api.admin.bookings.list;
    list({ status, query: query.trim(), sort, placeId, limit: pageSize, offset: page * pageSize })
      .then((res) => {
        if (!guard.isCurrent(id)) return;
        setData({ requests: res?.requests || [], total: res?.total || 0, counts: res?.counts_by_status || {} });
        setLoading(false);
      })
      .catch((err) => {
        if (!guard.isCurrent(id)) return;
        setError(err?.message || 'Couldn’t load the requests.');
        setLoading(false);
      });
  }, [guard, status, query, sort, page, pageSize, area, placeId, tick]);

  const changeStatus = useCallback(
    async (requestId, newStatus) => {
      setData((d) => ({
        ...d,
        requests: d.requests.map((r) => (r.id === requestId ? { ...r, status: newStatus } : r)),
      }));
      try {
        await api.admin.bookings.setStatus(requestId, newStatus);
      } catch (err) {
        setError(err?.message || 'Couldn’t save the status change.');
      }
      reload(); // on failure this puts the old status back
    },
    [reload]
  );

  return { requests: data.requests, total: data.total, counts: data.counts, loading, error, changeStatus, reload };
}
