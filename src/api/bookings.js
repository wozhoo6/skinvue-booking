import { request, clean } from './client';

export const bookings = {
  submit: (form) => request('POST', '/bookings', { body: clean(form) }),
};
