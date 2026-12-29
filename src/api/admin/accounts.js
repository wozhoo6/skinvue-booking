import { adminRequest, clean, seg } from '../client';

/** The people who sign in with Google. Invite-only: an invited account is pending until its first sign-in. */
export const adminAccounts = {
  list: ({ limit, offset } = {}) => adminRequest('GET', '/admin/accounts', { query: { limit, offset } }),

  /** role: 'admin' | 'clinic'; clinics also need placeIds. */
  invite: ({ name, email, role, placeIds }) =>
    adminRequest('POST', '/admin/accounts', { body: clean({ name, email, role, placeIds }) }),

  /** Only the keys present change. status: 'active' | 'suspended'; placeIds replaces the whole list. */
  update: (id, { name, status, placeIds }) =>
    adminRequest('PATCH', `/admin/accounts/${seg(id)}`, { body: clean({ name, status, placeIds }) }),
};
