import { useCallback, useState } from 'react';

/** A single banner message: notify(text, isError) replaces it, clear() removes it. */
export function useNotice() {
  const [notice, setNotice] = useState(null);
  const notify = useCallback((text, isError = false) => setNotice({ text, isError }), []);
  const clear = useCallback(() => setNotice(null), []);
  return { notice, notify, clear };
}
