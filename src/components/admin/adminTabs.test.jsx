import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import ClinicListTab from './ClinicListTab';
import PerformanceTab from './PerformanceTab';
import EventLogTab from './EventLogTab';

const noop = () => {};

const place = {
  id: 'p1',
  name: 'Sunny Derm',
  address: '1 Main St',
  is_disabled: false,
  addresses: [{ address_id: 7, priority_rank: 2 }],
  registered_clinics: [],
  dermatologists: [{ id: 1, name: 'Dr. Lee', source: 'manual', link_id: 3, confidence: 'high' }],
  hidden_dermatologists: [{ npi: '1234567890', name: 'Dr. Hidden' }],
  manual: { hours: [] },
};

const editor = {
  placeId: 'p1',
  place,
  loading: false,
  busy: null,
  select: vi.fn(),
  saveDetails: vi.fn(),
  saveHours: vi.fn(),
  setDisabled: vi.fn(),
  addDoctor: vi.fn(),
  removeDoctor: vi.fn(),
  restoreDoctor: vi.fn(),
  pin: vi.fn(),
  unpin: vi.fn(),
};

const directory = {
  clinics: [{ id: 'p1', name: 'Sunny Derm', city: 'Austin', zip: '78701', has_hours: false, priority_rank: 2 }],
  total: 120,
  offset: 0,
  pageSize: 50,
  missing: '',
  hasQuery: false,
  searchText: '',
  setSearchText: noop,
  submitSearch: noop,
  setMissing: noop,
  goTo: noop,
  loading: false,
};

const totals = { total_events: 4, clinics_receiving_referrals: 1, referrals_today: 0, referrals_this_month: 4 };
const filters = { clinicId: '', location: '', interactionType: '', dateFrom: '', dateTo: '' };
const filterProps = { filters, setFilter: noop, clearFilters: noop };

describe('admin tab components render from hook data', () => {
  it('ClinicListTab shows the list, paging and the selected clinic', () => {
    const html = renderToStaticMarkup(<ClinicListTab directory={directory} editor={editor} />);
    expect(html).toContain('Clinics (120)');
    expect(html).toContain('No hours');
    expect(html).toContain('1–50 of 120');
    expect(html).toContain('Sunny Derm');
    expect(html).toContain('Address #7 (pinned: 2)');
    expect(html).toContain('Dr. Lee');
    expect(html).toContain('Restore');
  });

  it('ClinicListTab asks for a selection when none is made', () => {
    const html = renderToStaticMarkup(
      <ClinicListTab directory={directory} editor={{ ...editor, placeId: null, place: null }} />
    );
    expect(html).toContain('Select a clinic');
  });

  it('PerformanceTab shows totals and one row per clinic', () => {
    const performance = {
      ...filterProps,
      summary: { totals, by_clinic: [{ clinic_id: 'p1', clinic_name: 'Sunny Derm', PHONE_CLICKED: 3, total: 4 }] },
      loading: false,
      exporting: false,
      apply: noop,
      exportCsv: noop,
    };
    const html = renderToStaticMarkup(<PerformanceTab performance={performance} clinics={[{ id: 'p1', name: 'Sunny Derm' }]} />);
    expect(html).toContain('Booking Requests');
    expect(html).toContain('Sunny Derm');
    expect(html).toContain('admin-report-total-cell');
  });

  it('EventLogTab groups events by clinic and offers more', () => {
    const eventLog = {
      ...filterProps,
      summary: { totals },
      log: {
        total: 300,
        interactions: [{ id: 1, clinic_id: 'p1', clinic_name: 'Sunny Derm', interaction_type: 'PHONE_CLICKED', created_at: '2026-11-12T14:30:00Z' }],
      },
      loading: false,
      loadingMore: false,
      hasMore: true,
      pageSize: 200,
      exporting: false,
      apply: noop,
      loadMore: noop,
      exportCsv: noop,
    };
    const html = renderToStaticMarkup(<EventLogTab eventLog={eventLog} clinics={[]} />);
    expect(html).toContain('Phone Click: 1');
    expect(html).toContain('Showing 1 of 300 matching events.');
    expect(html).toContain('Load 200 more');
  });
});
