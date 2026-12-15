import { useMemo, useRef } from 'react';

/** Take an id with next() before a request and only use the reply if isCurrent(id) is still true. */
export function useRequestGuard() {
  const counter = useRef(0);
  return useMemo(
    () => ({
      next: () => ++counter.current,
      current: () => counter.current,
      isCurrent: (id) => id === counter.current,
    }),
    []
  );
}
