import React from 'react';
import { EVENT_TYPE_FILTER_OPTIONS } from '../../utils/referralReport';

/** Totals tiles for a referral summary; the log tab leaves out booking requests. */
export function ReferralStats({ totals, showBookings = false }) {
  const tiles = [
    { label: 'Total Referral Events', value: totals.total_events, highlight: true },
    { label: 'Website Clicks', value: totals.WEBSITE_CLICKED || 0 },
    { label: 'Call Clicks', value: totals.PHONE_CLICKED || 0 },
    { label: 'Appointment Clicks', value: totals.APPOINTMENT_CLICKED || 0 },
    ...(showBookings ? [{ label: 'Booking Requests', value: totals.BOOKING_REQUESTED || 0 }] : []),
    { label: 'Clinics Receiving Referrals', value: totals.clinics_receiving_referrals },
    { label: 'Referrals Today', value: totals.referrals_today },
    { label: 'Referrals This Month', value: totals.referrals_this_month },
  ];
  return (
    <div className="admin-report-stats">
      {tiles.map((tile) => (
        <div key={tile.label} className={`admin-stat-tile${tile.highlight ? ' admin-stat-tile-highlight' : ''}`}>
          <span className="admin-stat-value">{tile.value}</span>
          <span className="admin-stat-label">{tile.label}</span>
        </div>
      ))}
    </div>
  );
}

/** The clinic / city / event type / date filter form shared by the two referral tabs. */
export default function ReferralFilters({ filters, setFilter, onClear, clinics }) {
  return (
    <div className="admin-log-filters">
      <div className="admin-form-row">
        <label>Clinic</label>
        <select value={filters.clinicId} onChange={(e) => setFilter('clinicId', e.target.value)}>
          <option value="">All clinics</option>
          {clinics.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <div className="admin-form-row">
        <label>Location (city)</label>
        <input
          placeholder="e.g. Los Angeles"
          value={filters.location}
          onChange={(e) => setFilter('location', e.target.value)}
        />
      </div>
      <div className="admin-form-row">
        <label>Event Type</label>
        <select value={filters.interactionType} onChange={(e) => setFilter('interactionType', e.target.value)}>
          {EVENT_TYPE_FILTER_OPTIONS.map(([value, label]) => (
            <option key={value || 'all'} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <div className="admin-form-row">
        <label>From</label>
        <input type="date" value={filters.dateFrom} onChange={(e) => setFilter('dateFrom', e.target.value)} />
      </div>
      <div className="admin-form-row">
        <label>To</label>
        <input type="date" value={filters.dateTo} onChange={(e) => setFilter('dateTo', e.target.value)} />
      </div>
      <div className="admin-form-row admin-log-filters-clear">
        <label>&nbsp;</label>
        <button type="button" className="admin-log-clear-btn" onClick={onClear}>
          Clear
        </button>
      </div>
    </div>
  );
}
