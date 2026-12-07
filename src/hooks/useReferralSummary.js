import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { collectPages } from '../utils/paging';
import { EMPTY_FILTERS, filterOptions, mergeSummaryPages } from '../utils/referralReport';
import { useRequestGuard } from './useRequestGuard';

/** The whole summary for some filters: the server pages the by-clinic rows, so every page is fetched and joined. */
export async function loadFullSummary(filters) {
  const options = filterOptions(filters);
  const { pages, complete } = await collectPages(
    (offset) => api.admin.referrals.summary({ ...options, offset: offset > 0 ? offset : undefined }),
    {
      count: (page) => page?.by_clinic?.length || 0,
      hasMore: (page) => page?.by_clinic_has_more === true,
    }
  );
  return mergeSummaryPages(pages, complete);
}

/** Filter form state for a referral report. Editing it changes nothing until the report is applied. */
export function useReferralFilters() {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const setFilter = useCallback((key, value) => setFilters((f) => ({ ...f, [key]: value })), []);
  const clearFilters = useCallback(() => setFilters(EMPTY_FILTERS), []);
  return { filters, setFilter, clearFilters };
}

/** Referral totals and the by-clinic breakdown. Loads on mount; apply() reloads with the current filters. */
export function useReferralSummary() {
  const guard = useRequestGuard();
  const { filters, setFilter, clearFilters } = useReferralFilters();
  const [state, setState] = useState({ summary: null, loading: true, error: null });

  const load = useCallback(
    async (applied) => {
      const id = guard.next();
      setState((s) => ({ ...s, loading: true, error: null }));
      try {
        const summary = await loadFullSummary(applied);
        if (guard.isCurrent(id)) setState({ summary, loading: false, error: null });
      } catch (error) {
        if (guard.isCurrent(id)) setState({ summary: null, loading: false, error });
      }
    },
    [guard]
  );

  useEffect(() => {
    load(EMPTY_FILTERS);
  }, [load]);

  const apply = useCallback(() => load(filters), [load, filters]);

  return { ...state, filters, setFilter, clearFilters, apply };
}
