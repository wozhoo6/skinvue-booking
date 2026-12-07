import { useCallback, useEffect, useState } from 'react';
import { useRequestGuard } from './useRequestGuard';

/**
 * Runs `load` on mount and whenever `deps` change, ignoring replies from superseded runs.
 * Returns { data, error, loading, reload }; data is undefined until a load succeeds.
 */
export function useAsyncData(load, deps = []) {
  const guard = useRequestGuard();
  const [state, setState] = useState({ data: undefined, error: null, loading: true });
  const [tick, setTick] = useState(0);

  const reload = useCallback(() => setTick((n) => n + 1), []);

  useEffect(() => {
    const id = guard.next();
    setState({ data: undefined, error: null, loading: true });
    Promise.resolve()
      .then(load)
      .then(
        (data) => guard.isCurrent(id) && setState({ data, error: null, loading: false }),
        (error) => guard.isCurrent(id) && setState({ data: undefined, error, loading: false })
      );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  return { ...state, reload };
}
