import { request, adminRequest, session } from './client';

export const auth = {
  /** Trades the admin key for a token and keeps it; a wrong key rejects with a 401. */
  async login(adminKey) {
    const data = await request('POST', '/auth/admin-login', { body: { admin_key: adminKey } });
    session.setToken(data.token);
    return data;
  },

  /** Forgets the token at once, then tells the server on a best-effort basis. */
  async logout() {
    const old = session.getToken();
    session.clear();
    if (!old) return;
    try {
      await request('POST', '/auth/logout', { token: old });
    } catch {
      // the token expires by itself anyway
    }
  },

  me: () => adminRequest('GET', '/auth/me'),
};
