import { request } from './client';

export const location = {
  detect: ({ signal } = {}) => request('GET', '/location/detect', { signal }),
};
