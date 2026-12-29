import React from 'react';
import AccountShell from '../AccountShell';

// Shared admin formatting helpers -------------------------------------------

// Request statuses, in the order a referral moves through them (matches the
// presentation's tracking slide).
export const REQUEST_STATUSES = [
  { key: 'new', label: 'New' },
  { key: 'contacting_clinic', label: 'Contacting Clinic' },
  { key: 'booked', label: 'Booked' },
  { key: 'attended', label: 'Attended' },
  { key: 'no_show', label: 'No Show' },
  { key: 'cancelled', label: 'Cancelled' },
  { key: 'closed', label: 'Closed' },
];

export const STATUS_LABELS = Object.fromEntries(REQUEST_STATUSES.map((s) => [s.key, s.label]));

/** Colour-coded status dropdown (the colour follows the chosen status). */
export function StatusSelect({ value, onChange, label = 'Status' }) {
  return (
    <span className={`ad-status-select is-${value}`}>
      <select
        value={value}
        aria-label={label}
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => onChange(e.target.value)}
      >
        {REQUEST_STATUSES.map((s) => (
          <option key={s.key} value={s.key}>{s.label}</option>
        ))}
      </select>
    </span>
  );
}

/** '2026-11-12T14:30' (patient-local, no zone) → 'Thu, Nov 12 · 2:30 PM' */
export function formatSlot(slot) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(slot || '');
  if (!match) return slot || '';
  const [, y, mo, d, h, mi] = match.map(Number);
  const date = new Date(y, mo - 1, d);
  const day = date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  const hour = ((h + 11) % 12) + 1;
  return `${day} · ${hour}:${String(mi).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

/**
 * A request window: '2026-11-12T14:30' + '2026-11-12T16:00' → 'Thu, Nov 12 · 2:30 PM – 4:00 PM'.
 * Requests made before end times existed have no `to`, so only the start shows.
 */
export function formatWindow(from, to) {
  const start = formatSlot(from);
  const endMatch = /^\d{4}-\d{2}-\d{2}T(\d{2}):(\d{2})$/.exec(to || '');
  if (!endMatch) return start;
  const h = Number(endMatch[1]);
  return `${start} – ${((h + 11) % 12) + 1}:${endMatch[2]} ${h < 12 ? 'AM' : 'PM'}`;
}

/** ISO timestamp → 'Nov 6, 2026, 9:41 AM' in the viewer's time zone. */
export function formatTimestamp(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** Every /admin page renders inside this; nothing shows until an admin signs in, and a rejected token brings the gate back. */
function AdminShell(props) {
  return <AccountShell role="admin" {...props} />;
}

export default AdminShell;
