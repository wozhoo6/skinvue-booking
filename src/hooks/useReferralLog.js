import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { collectPages, csvOfPage, mergeById } from '../utils/paging';
import { EMPTY_FILTERS, downloadCsv, filterOptions } from '../utils/referralReport';
import { useRequestGuard } from './useRequestGuard';
import { useReferralSummary } from './useReferralSummary';

export const LOG_PAGE_SIZE = 200;

/**
 * The Referral Event Log tab: summary totals and the event rows for one set of filters, more rows on
 * request, and a CSV export of everything that matches. apply() reloads both with the current filters.
 */
export function useReferralLog() {
  const guard = useRequestGuard();
  const report = useReferralSummary();
  const { filters } = report;
  const applied = useRef(EMPTY_FILTERS); // the filters the rows on screen were fetched with
  const [log, setLog] = useState(null);
  const [logLoading, setLogLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState(null);

  const loadFirst = useCallback(
    async (next) => {
      const id = guard.next();
      applied.current = next;
      setLogLoading(true);
      setLoadingMore(false);
      setError(null);
      try {
        const data = await api.admin.referrals.log({ ...filterOptions(next), limit: LOG_PAGE_SIZE });
        if (guard.isCurrent(id)) setLog(data);
      } catch (err) {
        if (!guard.isCurrent(id)) return;
        setLog(null);
        setError(err);
      } finally {
        if (guard.isCurrent(id)) setLogLoading(false);
      }
    },
    [guard]
  );

  useEffect(() => {
    loadFirst(EMPTY_FILTERS);
  }, [loadFirst]);

  const { apply: applySummary } = report;
  const apply = useCallback(() => {
    applySummary();
    loadFirst(filters);
  }, [applySummary, loadFirst, filters]);

  // Pages through the search already on screen, even if the inputs were edited since.
  const loadMore = useCallback(async () => {
    if (!log || logLoading || loadingMore) return;
    const id = guard.current();
    setLoadingMore(true);
    try {
      const data = await api.admin.referrals.log({
        ...filterOptions(applied.current),
        limit: LOG_PAGE_SIZE,
        offset: log.interactions.length,
      });
      if (!guard.isCurrent(id)) return;
      setLog(
        (prev) =>
          prev && {
            ...prev,
            total: data?.total ?? prev.total,
            interactions: mergeById(prev.interactions, data?.interactions || []),
          }
      );
    } catch (err) {
      if (guard.isCurrent(id)) setError(err);
    } finally {
      if (guard.isCurrent(id)) setLoadingMore(false);
    }
  }, [guard, log, logLoading, loadingMore]);

  // The server returns the CSV in pages (header on the first), so they are fetched in turn and joined.
  const exportCsv = useCallback(async () => {
    setExporting(true);
    setExportError(null);
    try {
      const options = filterOptions(filters);
      const { pages, complete } = await collectPages(
        (offset) => api.admin.referrals.exportCsv({ ...options, offset: offset > 0 ? offset : undefined }),
        {
          count: (page) => (typeof page === 'string' ? 0 : page?.count || 0),
          hasMore: (page) => page?.has_more === true,
        }
      );
      if (!complete) {
        throw new Error('That export is too large to build here. Narrow the dates or the clinic and try again.');
      }
      downloadCsv('referral_interactions.csv', pages.map(csvOfPage).join(''));
    } catch (err) {
      setExportError(err);
    } finally {
      setExporting(false);
    }
  }, [filters]);

  return {
    filters,
    setFilter: report.setFilter,
    clearFilters: report.clearFilters,
    summary: report.summary,
    log,
    loading: report.loading || logLoading,
    loadingMore,
    hasMore: Boolean(log) && log.interactions.length < log.total,
    pageSize: LOG_PAGE_SIZE,
    error: report.error || error,
    apply,
    loadMore,
    exporting,
    exportError,
    exportCsv,
  };
}
