import { adminRequest, seg, toSnake } from '../client';

// filters: { clinicId, location, interactionType, dateFrom, dateTo, limit, offset }
export const adminReferrals = {
  summary: (filters = {}) => adminRequest('GET', '/admin/referrals/summary', { query: toSnake(filters) }),
  log: (filters = {}) => adminRequest('GET', '/admin/referrals/log', { query: toSnake(filters) }),
  exportCsv: (filters = {}) => adminRequest('GET', '/admin/referrals/export', { query: toSnake(filters) }),
  trail: (referralId, { limit, offset } = {}) =>
    adminRequest('GET', `/admin/referrals/trail/${seg(referralId)}`, { query: { limit, offset } }),
};
