/**
 * Pure rules for a clinic's custom values and the Google/Custom switches, mirroring the API's
 * UpdatePlaceRequest, UpdateDisplaySettings and ResolvePlaceFields.
 */
import { EDITOR_DAYS } from './hoursEditor';
import { formatTime } from './clinicHours';

export const ADDRESS_KEYS = ['address', 'city', 'state', 'zip', 'lat', 'lng'];
export const DETAIL_KEYS = ['name', ...ADDRESS_KEYS, 'description', 'website', 'phone'];
export const MAX_LENGTH = { name: 200, address: 300, city: 120, state: 60, zip: 20, description: 2000, website: 500 };

const COORDINATE_LIMIT = { lat: 90, lng: 180 };

const isFilled = (value) => value !== null && value !== undefined && String(value).trim() !== '';

/** A readable problem with one custom value, or null. Empty is valid (it clears the value). */
export function fieldError(field, raw) {
  const value = String(raw ?? '').trim();
  if (!value) return null;
  const limit = COORDINATE_LIMIT[field];
  if (limit) {
    const number = Number(value);
    return Number.isFinite(number) && Math.abs(number) <= limit ? null : `Enter a number from -${limit} to ${limit}.`;
  }
  if (field === 'phone') {
    return /^[0-9+()xX. -]{7,30}$/.test(value) ? null : 'Use 7 to 30 characters: digits, spaces and + ( ) - . x';
  }
  if (field === 'website' && (value.length > MAX_LENGTH.website || !/^https?:\/\/\S+$/i.test(value))) {
    return `Enter a web address starting with http:// or https://, up to ${MAX_LENGTH.website} characters.`;
  }
  return value.length > MAX_LENGTH[field] ? `Keep this to ${MAX_LENGTH[field]} characters or fewer.` : null;
}

/** The saved custom values as input strings. */
export function formValues(place) {
  return Object.fromEntries(DETAIL_KEYS.map((key) => [key, String(place.manual?.[key] ?? '')]));
}

/** Only the changed values, ready to save: null clears, coordinates are numbers. Validate first. */
export function buildPatch(place, values) {
  const saved = formValues(place);
  const patch = {};
  for (const key of DETAIL_KEYS) {
    const convert = (text) => {
      const trimmed = text.trim();
      if (!trimmed) return null;
      return COORDINATE_LIMIT[key] ? Number(trimmed) : trimmed;
    };
    const next = convert(values[key]);
    if (next !== convert(saved[key])) patch[key] = next;
  }
  return patch;
}

/** Whether the saved data lets a switch be moved to Custom (for doctors: Custom or Both). */
export function customAvailable(place, field) {
  if (field === 'doctors') return (place.dermatologists || []).some((d) => d.source === 'manual');
  if (field === 'hours') return (place.manual?.hours || []).length > 0;
  if (field === 'address') return ADDRESS_KEYS.every((key) => isFilled(place.manual?.[key]));
  return isFilled(place.manual?.[field]);
}

/** Whether the public page lists this doctor when the doctors switch is 'google', 'custom' or 'both'. */
export function doctorVisible(doctor, choice) {
  if (doctor.source === 'manual') return choice !== 'google';
  return choice !== 'custom' && doctor.confidence === 'high';
}

export const pickKeys = (object, keys) =>
  Object.fromEntries(keys.filter((key) => key in object).map((key) => [key, object[key]]));

/** One line such as "Mon–Fri 8:00 AM – 5:00 PM; Sat …"; closed days are left out. */
export function hoursSummary(periods) {
  const groups = [];
  let previous = null;
  (weekSummary(periods) || []).forEach(([, text], i) => {
    const short = EDITOR_DAYS[i][0];
    if (text !== 'Closed') {
      if (text === previous) groups[groups.length - 1].to = short;
      else groups.push({ from: short, to: short, text });
    }
    previous = text;
  });
  return groups.map((g) => `${g.from === g.to ? g.from : `${g.from}–${g.to}`} ${g.text}`).join('; ');
}

/** [day name, hours text] rows, Monday first, or null when there are no periods. */
export function weekSummary(periods) {
  if (!periods?.length) return null;
  const shortName = Object.fromEntries(EDITOR_DAYS.map(([key, num]) => [num, key]));
  return EDITOR_DAYS.map(([, num, label]) => {
    const text = periods
      .filter((p) => p.day_of_week === num)
      .sort((a, b) => a.open_time.localeCompare(b.open_time))
      .map((p) => {
        const range = `${formatTime(p.open_time)} – ${formatTime(p.close_time)}`;
        const overnight = p.close_day_of_week != null && p.close_day_of_week !== num;
        return overnight ? `${range} (${shortName[p.close_day_of_week]})` : range;
      })
      .join(', ');
    return [label, text || 'Closed'];
  });
}
