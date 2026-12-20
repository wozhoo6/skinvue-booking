import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useRequestGuard } from './useRequestGuard';

export const ACCOUNT_PAGE_SIZE = 50;

/**
 * One page of the accounts (the people who sign in with Google), plus invite and update.
 * invite() and update() resolve to { ok: true } or { ok: false, message }, and reload the page on success.
 */
export function useAdminAccounts() {
  const guard = useRequestGuard();
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ accounts: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = guard.next();
    setLoading(true);
    setError(null);
    api.admin.accounts
      .list({ limit: ACCOUNT_PAGE_SIZE, offset: page * ACCOUNT_PAGE_SIZE })
      .then((res) => {
        if (!guard.isCurrent(id)) return;
        setData({ accounts: res?.accounts || [], total: res?.total || 0 });
        setLoading(false);
      })
      .catch((err) => {
        if (!guard.isCurrent(id)) return;
        setError(err?.message || 'Couldn’t load the accounts.');
        setLoading(false);
      });
  }, [guard, page, tick]);

  const reload = useCallback(() => setTick((n) => n + 1), []);

  const save = useCallback(
    async (job) => {
      try {
        await job();
        reload();
        return { ok: true };
      } catch (err) {
        return { ok: false, message: err?.message || 'Couldn’t save the account.' };
      }
    },
    [reload]
  );

  const invite = useCallback((values) => save(() => api.admin.accounts.invite(values)), [save]);
  const update = useCallback((id, patch) => save(() => api.admin.accounts.update(id, patch)), [save]);

  return {
    accounts: data.accounts,
    total: data.total,
    page,
    setPage,
    pageSize: ACCOUNT_PAGE_SIZE,
    loading,
    error,
    reload,
    invite,
    update,
  };
}
