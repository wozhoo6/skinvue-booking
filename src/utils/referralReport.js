/** Shared pieces of the admin referral reports: filter shape, labels, CSV and grouping. */

export const EVENT_TYPE_FILTER_OPTIONS = [
  ['', 'All event types'],
  ['CLINIC_VIEWED', 'Clinic Viewed'],
  ['PHONE_CLICKED', 'Phone Click'],
  ['WEBSITE_CLICKED', 'Website Click'],
  ['MAP_CLICKED', 'Map Click'],
  ['APPOINTMENT_CLICKED', 'Appointment Click'],
  ['BOOKING_REQUESTED', 'Booking Request'],
];

export const EVENT_TYPE_LABELS = Object.fromEntries(EVENT_TYPE_FILTER_OPTIONS.filter(([value]) => value));

/** How surely a Google place belongs to the registered (NPI) clinic we would contact. */
export const MATCH_CONFIDENCE_LABELS = {
  address_verified: 'Address verified',
  name_match: 'Name match',
  needs_review: 'Needs review',
};

export const EMPTY_FILTERS = {
  clinicId: '',
  location: '',
  interactionType: '',
  dateFrom: '',
  dateTo: '',
};

/** Filter form state to API options (the client drops the blank ones). */
export function filterOptions(filters) {
  return { ...filters, location: filters.location.trim() };
}

/**
 * Joins the pages of a summary into one. The totals come from the first page; a clinic that sat
 * on the edge of two pages (events arrived between the calls) is kept once.
 */
export function mergeSummaryPages(pages, complete = true) {
  if (pages.length === 1) return pages[0];
  const byClinic = new Map();
  for (const page of pages) {
    for (const row of page.by_clinic || []) byClinic.set(row.clinic_id, row);
  }
  return { ...pages[0], by_clinic: [...byClinic.values()], by_clinic_has_more: !complete };
}

const csvCell = (value) => {
  const text = value === null || value === undefined ? '' : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const PERFORMANCE_COLUMNS = [
  ['Clinic', (row) => row.clinic_name],
  ['Clinic ID', (row) => row.clinic_id],
  ['Clinic Views', (row) => row.CLINIC_VIEWED || 0],
  ['Phone Clicks', (row) => row.PHONE_CLICKED || 0],
  ['Website Clicks', (row) => row.WEBSITE_CLICKED || 0],
  ['Appointment Clicks', (row) => row.APPOINTMENT_CLICKED || 0],
  ['Booking Requests', (row) => row.BOOKING_REQUESTED || 0],
  ['Map Clicks', (row) => row.MAP_CLICKED || 0],
  ['Total', (row) => row.total],
];

/** The by-clinic breakdown of a summary as CSV text. */
export function performanceCsv(summary) {
  const header = PERFORMANCE_COLUMNS.map(([label]) => csvCell(label)).join(',');
  const rows = (summary?.by_clinic || []).map((row) =>
    PERFORMANCE_COLUMNS.map(([, read]) => csvCell(read(row))).join(',')
  );
  return [header, ...rows].join('\r\n');
}

export function downloadCsv(filename, text) {
  const blob = new Blob([text], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/** "Nov 12, 2026, 2:30 PM UTC". A timestamp without a zone is read as UTC. */
export function formatLogTimestamp(value) {
  if (!value) return '—';
  const iso = value.includes('T') ? value : value.replace(' ', 'T');
  const hasZone = /(Z|[+-]\d{2}:?\d{2})$/.test(iso);
  const date = new Date(hasZone ? iso : `${iso}Z`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
    timeZoneName: 'short',
  });
}

/** One group per clinic with a total and a per-event-type count, the most active first. */
export function groupInteractionsByClinic(interactions) {
  const groups = new Map();
  for (const row of interactions) {
    const key = row.clinic_id || `unknown:${row.clinic_name || 'Unknown clinic'}`;
    if (!groups.has(key)) {
      groups.set(key, {
        key,
        clinicName: row.clinic_name || 'Unknown clinic',
        clinicLocation: row.clinic_city || row.search_location || null,
        total: 0,
        byType: {},
        events: [],
      });
    }
    const group = groups.get(key);
    group.total += 1;
    group.byType[row.interaction_type] = (group.byType[row.interaction_type] || 0) + 1;
    group.events.push(row);
  }
  return Array.from(groups.values()).sort((a, b) => b.total - a.total);
}
