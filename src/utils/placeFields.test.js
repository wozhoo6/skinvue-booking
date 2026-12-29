import { describe, expect, it } from 'vitest';
import {
  buildPatch,
  customAvailable,
  doctorVisible,
  fieldError,
  formValues,
  weekSummary,
} from './placeFields';

const address = { address: '1 Main St', city: 'Austin', state: 'TX', zip: '78701', lat: 30.2, lng: -97.7 };

describe('fieldError', () => {
  it('accepts empty values', () => {
    for (const field of Object.keys(formValues({}))) expect(fieldError(field, '')).toBeNull();
  });

  it.each([
    ['name', 200],
    ['address', 300],
    ['city', 120],
    ['state', 60],
    ['zip', 20],
    ['description', 2000],
  ])('limits %s to %i characters', (field, max) => {
    expect(fieldError(field, 'a'.repeat(max))).toBeNull();
    expect(fieldError(field, 'a'.repeat(max + 1))).toContain(String(max));
  });

  it('keeps coordinates numeric and in range', () => {
    expect(fieldError('lat', '-90')).toBeNull();
    expect(fieldError('lat', '90.1')).toBeTruthy();
    expect(fieldError('lat', 'north')).toBeTruthy();
    expect(fieldError('lng', '180')).toBeNull();
    expect(fieldError('lng', '-180.5')).toBeTruthy();
  });

  it('checks website and phone like the API', () => {
    expect(fieldError('website', 'https://example.com')).toBeNull();
    expect(fieldError('website', 'example.com')).toBeTruthy();
    expect(fieldError('website', `https://${'a'.repeat(500)}`)).toBeTruthy();
    expect(fieldError('phone', '(555) 123-4567')).toBeNull();
    expect(fieldError('phone', '12345')).toBeTruthy();
  });
});

describe('buildPatch', () => {
  it('sends only changed fields, coordinates as numbers, cleared ones as null', () => {
    const place = { manual: { ...address, name: 'Old' } };
    const values = { ...formValues(place), name: '  ', lat: ' 31.5 ', city: 'Waco' };
    expect(buildPatch(place, values)).toEqual({ name: null, city: 'Waco', lat: 31.5 });
  });

  it('is empty when nothing changed, including a coordinate written differently', () => {
    const place = { manual: { ...address, lat: '30.200000' } };
    expect(buildPatch(place, { ...formValues(place), lat: '30.2' })).toEqual({});
  });

  it('keeps a zero coordinate', () => {
    expect(buildPatch({}, { ...formValues({}), lat: '0' })).toEqual({ lat: 0 });
    expect(formValues({ manual: { lat: 0 } }).lat).toBe('0');
  });
});

describe('customAvailable', () => {
  it('needs a saved value for a single field', () => {
    expect(customAvailable({}, 'name')).toBe(false);
    expect(customAvailable({ manual: { name: 'A' } }, 'name')).toBe(true);
  });

  it('needs all six address parts', () => {
    expect(customAvailable({ manual: { ...address, lat: 0 } }, 'address')).toBe(true);
    for (const key of Object.keys(address)) {
      expect(customAvailable({ manual: { ...address, [key]: null } }, 'address')).toBe(false);
    }
  });

  it('needs a saved period for hours and an added doctor for doctors', () => {
    expect(customAvailable({ manual: { hours: [] } }, 'hours')).toBe(false);
    expect(customAvailable({ manual: { hours: [{ day_of_week: 1 }] } }, 'hours')).toBe(true);
    expect(customAvailable({ dermatologists: [{ source: 'scraped' }] }, 'doctors')).toBe(false);
    expect(customAvailable({ dermatologists: [{ source: 'manual' }] }, 'doctors')).toBe(true);
  });
});

describe('doctorVisible', () => {
  const high = { source: 'scraped', confidence: 'high' };
  const low = { source: 'scraped', confidence: 'medium' };
  const added = { source: 'manual', confidence: 'high' };

  it('follows the doctors switch', () => {
    expect([high, low, added].map((d) => doctorVisible(d, 'google'))).toEqual([true, false, false]);
    expect([high, low, added].map((d) => doctorVisible(d, 'custom'))).toEqual([false, false, true]);
    expect([high, low, added].map((d) => doctorVisible(d, 'both'))).toEqual([true, false, true]);
  });
});

describe('weekSummary', () => {
  it('lists each day Monday first, with split shifts and overnight closes', () => {
    const week = weekSummary([
      { day_of_week: 1, open_time: '13:00', close_day_of_week: 1, close_time: '17:00' },
      { day_of_week: 1, open_time: '08:00', close_day_of_week: 1, close_time: '12:00' },
      { day_of_week: 5, open_time: '22:00', close_day_of_week: 6, close_time: '02:00' },
    ]);
    expect(week[0]).toEqual(['Monday', '8:00 AM – 12:00 PM, 1:00 PM – 5:00 PM']);
    expect(week[1]).toEqual(['Tuesday', 'Closed']);
    expect(week[4]).toEqual(['Friday', '10:00 PM – 2:00 AM (Sat)']);
  });

  it('is null without periods', () => {
    expect(weekSummary([])).toBeNull();
    expect(weekSummary(undefined)).toBeNull();
  });
});
