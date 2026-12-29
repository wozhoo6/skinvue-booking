import { describe, expect, it } from 'vitest';
import { hoursSummary, pickKeys } from './placeFields';

const day = (day_of_week, open_time = '08:00', close_time = '17:00') => ({
  day_of_week, open_time, close_day_of_week: day_of_week, close_time,
});

describe('hoursSummary', () => {
  it('groups neighbouring days with the same hours and leaves closed days out', () => {
    const periods = [1, 2, 3, 4, 5].map((n) => day(n)).concat(day(6, '09:00', '12:00'));
    expect(hoursSummary(periods)).toBe('Mon–Fri 8:00 AM – 5:00 PM; Sat 9:00 AM – 12:00 PM');
  });

  it('is empty without periods', () => {
    expect(hoursSummary([])).toBe('');
  });
});

describe('pickKeys', () => {
  it('keeps only the named keys that are present, including null', () => {
    expect(pickKeys({ name: 'A', phone: null, website: 'x' }, ['name', 'phone', 'city'])).toEqual({ name: 'A', phone: null });
  });
});
