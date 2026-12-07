import { useCallback, useEffect, useState } from 'react';
import { api, session } from '../api';

/**
 * The admin session: sign in with the key, sign out, and drop back to signed-out
 * when the API rejects the token. signIn() never throws: it resolves to true or false and reports failures through `error`.
 */
export function useAdminAuth() {
  const [token, setToken] = useState(() => session.getToken());
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => session.onExpire(() => setToken('')), []);

  const signIn = useCallback(async (adminKey) => {
    setSigningIn(true);
    setError(null);
    try {
      await api.auth.login(adminKey);
      setToken(session.getToken());
      return true;
    } catch (err) {
      setError(err);
      return false;
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signOut = useCallback(() => {
    api.auth.logout();
    setToken('');
  }, []);

  return { token, isSignedIn: Boolean(token), signIn, signOut, signingIn, error };
}
