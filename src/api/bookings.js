import { request, clean } from './client';

export const bookings = {
  submit: (form) => request('POST', '/booking-requests', { body: clean(form) }),
};
