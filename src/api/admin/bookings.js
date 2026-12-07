import { adminRequest, clean, seg, toSnake } from '../client';

export const adminBookings = {
  list: ({ status, query, placeId, sort, limit, offset } = {}) =>
    adminRequest('GET', '/admin/booking-requests', {
      query: toSnake({ status, query, placeId, sort, limit, offset }),
    }),

  setStatus: (id, status, note) =>
    adminRequest('PATCH', `/admin/booking-requests/${seg(id)}/status`, { body: clean({ status, note }) }),

  remove: (id) => adminRequest('DELETE', `/admin/booking-requests/${seg(id)}`),
};
