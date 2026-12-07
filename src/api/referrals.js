import { request, clean } from './client';

export const referrals = {
  track: (event, { keepalive = false } = {}) =>
    request('POST', '/referrals/interactions', { body: clean(event), keepalive }),
};
