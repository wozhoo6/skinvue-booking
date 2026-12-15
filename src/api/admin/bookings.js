import { adminRequest, clean, seg, toSnake } from '../client';

export const adminBookings = {
  list: ({ status, query, placeId, sort, limit, offset } = {}) =>
    adminRequest('GET', '/admin/bookings', {
      query: toSnake({ status, query, placeId, sort, limit, offset }),
    }),

  setStatus: (id, status, note) =>
    adminRequest('PATCH', `/admin/bookings/${seg(id)}`, { body: clean({ status, note }) }),

  remove: (id) => adminRequest('DELETE', `/admin/bookings/${seg(id)}`),
};
