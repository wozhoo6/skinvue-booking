import { useCallback, useEffect, useState } from 'react';
import { api, session, isUnauthorized } from '../api';
import { supabase } from '../lib/supabase';

// Each page mounts its own shell, so the last /auth/me answer is kept here to avoid re-checking on every tab change.
let knownAccount = null;
export const rememberAccount = (account) => {
  knownAccount = account;
};

/**
 * The signed-in session for one area of the app (`role` is 'admin' or 'clinic'). Two ways in, one token for the API:
 * the admin key (signIn) or Google through Supabase (signInWithGoogle). A Google session's access token is copied into
 * `session`, so the API client needs no changes. Once there is a token, GET /auth/me says who it belongs to.
 *
 * isSignedIn:  the token belongs to an active account with this role.
 * checking:    a token exists and /auth/me hasn't answered yet.
 * wrongRole:   signed in, but as another role (the page shows a pointer to the right sign-in).
 * A Google account that isn't invited or is suspended (403 on /auth/me) is signed out and reported through `error`.
 * signIn() never throws: it resolves to true or false and reports failures through `error`.
 */
export function useAuthSession(role) {
  const [token, setToken] = useState(() => session.getToken());
  const [account, setAccount] = useState(() => (session.getToken() ? knownAccount : null));
  const [checking, setChecking] = useState(() => Boolean(session.getToken()) && !knownAccount);
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState(null);

  const endSession = useCallback(() => {
    session.clear();
    rememberAccount(null);
    supabase?.auth.signOut();
    setToken('');
    setAccount(null);
  }, []);

  // The API rejected the token: drop it, and the Google session too so a reload doesn't sign back in.
  useEffect(() => session.onExpire(() => endSession()), [endSession]);

  // Back from Google (or a refreshed token): hand the current access token to the API client.
  useEffect(() => {
    if (!supabase) return undefined;
    const { data } = supabase.auth.onAuthStateChange((_event, googleSession) => {
      if (!googleSession?.access_token) return;
      session.setToken(googleSession.access_token);
      setToken(googleSession.access_token);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // Learn who the token belongs to. A refreshed Google token only changes `token`, so it asks again quietly.
  useEffect(() => {
    if (!token) {
      rememberAccount(null);
      setAccount(null);
      setChecking(false);
      return undefined;
    }
    let current = true;
    if (!knownAccount) setChecking(true);
    api.auth
      .me()
      .then((me) => {
        if (!current) return;
        rememberAccount(me);
        setAccount(me);
      })
      .catch((err) => {
        if (!current || isUnauthorized(err)) return; // a 401 already ended the session
        setError(err);
        if (err?.status === 403) endSession(); // not invited, or suspended
      })
      .finally(() => current && setChecking(false));
    return () => {
      current = false;
    };
  }, [token, endSession]);

  const signIn = useCallback(async (adminKey) => {
    setSigningIn(true);
    setError(null);
    try {
      await api.auth.login(adminKey);
      rememberAccount(null);
      setToken(session.getToken());
      return true;
    } catch (err) {
      setError(err);
      return false;
    } finally {
      setSigningIn(false);
    }
  }, []);

  /** Leaves the page for Google and comes back to this area's home (/admin or /clinic). */
  const signInWithGoogle = useCallback(async () => {
    if (!supabase) return false;
    setError(null);
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/${role}` },
    });
    if (oauthError) {
      setError(oauthError);
      return false;
    }
    return true;
  }, [role]);

  const signOut = useCallback(() => {
    api.auth.logout();
    endSession();
  }, [endSession]);

  return {
    token,
    account,
    isSignedIn: Boolean(token && account && account.role === role),
    checking,
    wrongRole: account && account.role !== role ? account.role : null,
    signIn,
    signInWithGoogle,
    googleEnabled: Boolean(supabase),
    signOut,
    signingIn,
    error,
  };
}
