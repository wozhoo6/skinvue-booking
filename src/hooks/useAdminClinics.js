import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useRequestGuard } from './useRequestGuard';

export const CLINIC_PAGE_SIZE = 50;

/**
 * One page of the admin clinic directory (pinned first, then by name) with search, the "missing"
 * filter and paging. The typed text in `searchText` is only sent by submitSearch().
 */
export function useAdminClinics() {
  const guard = useRequestGuard();
  const [query, setQuery] = useState({ search: '', missing: '', offset: 0 });
  const [searchText, setSearchText] = useState('');
  const [data, setData] = useState({ clinics: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = guard.next();
    setLoading(true);
    setError(null);
    api.admin.places
      .list({ search: query.search, missing: query.missing, limit: CLINIC_PAGE_SIZE, offset: query.offset })
      .then((res) => {
        if (!guard.isCurrent(id)) return;
        setData({ clinics: res?.clinics || [], total: res?.total || 0 });
        setLoading(false);
      })
      .catch((err) => {
        if (!guard.isCurrent(id)) return;
        setData({ clinics: [], total: 0 });
        setError(err);
        setLoading(false);
      });
  }, [guard, query, tick]);

  const reload = useCallback(() => setTick((n) => n + 1), []);
  const submitSearch = useCallback(
    () => setQuery((q) => ({ ...q, search: searchText.trim(), offset: 0 })),
    [searchText]
  );
  const setMissing = useCallback((missing) => setQuery((q) => ({ ...q, missing, offset: 0 })), []);
  const goTo = useCallback((offset) => setQuery((q) => ({ ...q, offset: Math.max(0, offset) })), []);

  return {
    clinics: data.clinics,
    total: data.total,
    offset: query.offset,
    pageSize: CLINIC_PAGE_SIZE,
    missing: query.missing,
    hasQuery: Boolean(query.missing || query.search),
    searchText,
    setSearchText,
    submitSearch,
    setMissing,
    goTo,
    loading,
    error,
    reload,
  };
}
