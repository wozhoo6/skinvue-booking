import { describe, expect, it } from 'vitest';
import {
  filterOptions,
  formatLogTimestamp,
  groupInteractionsByClinic,
  mergeSummaryPages,
  performanceCsv,
} from './referralReport';

describe('mergeSummaryPages', () => {
  it('returns a single page untouched', () => {
    const page = { totals: { total_events: 3 }, by_clinic: [{ clinic_id: 'a' }] };
    expect(mergeSummaryPages([page])).toBe(page);
  });

  it('keeps the first totals, joins the clinics once and flags an incomplete set', () => {
    const first = { totals: { total_events: 9 }, by_clinic: [{ clinic_id: 'a', total: 1 }, { clinic_id: 'b', total: 1 }] };
    const second = { totals: { total_events: 10 }, by_clinic: [{ clinic_id: 'b', total: 2 }, { clinic_id: 'c', total: 1 }] };
    const merged = mergeSummaryPages([first, second], false);
    expect(merged.totals.total_events).toBe(9);
    expect(merged.by_clinic.map((c) => c.clinic_id)).toEqual(['a', 'b', 'c']);
    expect(merged.by_clinic.find((c) => c.clinic_id === 'b').total).toBe(2);
    expect(merged.by_clinic_has_more).toBe(true);
  });
});

describe('performanceCsv', () => {
  it('writes a header and one row per clinic, quoting what needs it', () => {
    const csv = performanceCsv({
      by_clinic: [{ clinic_id: 'p1', clinic_name: 'Derm, "Best" Clinic', PHONE_CLICKED: 2, total: 5 }],
    });
    const [header, row] = csv.split('\r\n');
    expect(header).toBe('Clinic,Clinic ID,Clinic Views,Phone Clicks,Website Clicks,Appointment Clicks,Booking Requests,Map Clicks,Total');
    expect(row).toBe('"Derm, ""Best"" Clinic",p1,0,2,0,0,0,0,5');
  });

  it('is just the header for an empty summary', () => {
    expect(performanceCsv(null).split('\r\n')).toHaveLength(1);
  });
});

describe('groupInteractionsByClinic', () => {
  it('groups events per clinic, counts types and puts the busiest first', () => {
    const groups = groupInteractionsByClinic([
      { id: 1, clinic_id: 'a', clinic_name: 'A', interaction_type: 'PHONE_CLICKED' },
      { id: 2, clinic_id: 'b', clinic_name: 'B', clinic_city: 'Austin', interaction_type: 'PHONE_CLICKED' },
      { id: 3, clinic_id: 'b', clinic_name: 'B', interaction_type: 'MAP_CLICKED' },
      { id: 4, clinic_name: null, search_location: 'Reno', interaction_type: 'CLINIC_VIEWED' },
    ]);
    expect(groups.map((g) => g.clinicName)).toEqual(['B', 'A', 'Unknown clinic']);
    expect(groups[0].total).toBe(2);
    expect(groups[0].byType).toEqual({ PHONE_CLICKED: 1, MAP_CLICKED: 1 });
    expect(groups[0].clinicLocation).toBe('Austin');
    expect(groups[2].clinicLocation).toBe('Reno');
  });
});

describe('formatLogTimestamp', () => {
  it('reads a zone-less value as UTC', () => {
    expect(formatLogTimestamp('2026-11-12 14:30:00')).toContain('2:30 PM');
  });
  it('shows a dash for nothing and the raw text for junk', () => {
    expect(formatLogTimestamp(null)).toBe('—');
    expect(formatLogTimestamp('not a date')).toBe('not a date');
  });
});

describe('filterOptions', () => {
  it('trims the city and leaves the rest', () => {
    expect(filterOptions({ clinicId: 'p1', location: '  Austin ', interactionType: '', dateFrom: '', dateTo: '' })).toEqual({
      clinicId: 'p1',
      location: 'Austin',
      interactionType: '',
      dateFrom: '',
      dateTo: '',
    });
  });
});
