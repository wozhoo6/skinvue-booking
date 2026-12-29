import React from 'react';
import { useClinicActivity, ACTIVITY_PAGE_SIZE } from '../../hooks/useClinicActivity';
import { EVENT_TYPE_FILTER_OPTIONS, EVENT_TYPE_LABELS, formatLogTimestamp } from '../../utils/referralReport';
import { Icon } from '../Icons';
import './clinic.css';

const TILES = [
  ['Clinic views', 'CLINIC_VIEWED'],
  ['Phone clicks', 'PHONE_CLICKED'],
  ['Website clicks', 'WEBSITE_CLICKED'],
  ['Map clicks', 'MAP_CLICKED'],
  ['Appointment clicks', 'APPOINTMENT_CLICKED'],
  ['Booking requests', 'BOOKING_REQUESTED'],
];

/** How patients found and contacted this clinic: totals and the newest events, for a date range and event type. */
export default function ClinicActivityTab({ placeId }) {
  const { filters, setFilter, apply, clear, summary, log, loading, loadingMore, error, loadMore } =
    useClinicActivity(placeId);
  const totals = summary?.totals || {};
  const hasMore = log.interactions.length < log.total;

  return (
    <section className="ad-card">
      <div className="ad-card-head">
        <h2>Visitor activity</h2>
      </div>

      {error && (
        <p className="ad-alert" role="alert">
          <Icon name="alert" size={18} /> <span>{error}</span>
        </p>
      )}

      <div className="admin-report-stats">
        {TILES.map(([label, key]) => (
          <div key={key} className="admin-stat-tile">
            <span className="admin-stat-value">{summary ? totals[key] || 0 : '–'}</span>
            <span className="admin-stat-label">{label}</span>
          </div>
        ))}
      </div>

      <form
        className="cl-filters"
        onSubmit={(e) => {
          e.preventDefault();
          apply();
        }}
      >
        <label>
          From
          <input type="date" value={filters.dateFrom} onChange={(e) => setFilter('dateFrom', e.target.value)} />
        </label>
        <label>
          To
          <input type="date" value={filters.dateTo} onChange={(e) => setFilter('dateTo', e.target.value)} />
        </label>
        <label>
          Event
          <select value={filters.interactionType} onChange={(e) => setFilter('interactionType', e.target.value)}>
            {EVENT_TYPE_FILTER_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <button type="submit" className="ad-btn primary" disabled={loading}>Apply</button>
        <button type="button" className="ad-btn ghost" disabled={loading} onClick={clear}>Clear</button>
      </form>

      <div className="admin-report-table-wrap">
        <table className="admin-report-table">
          <thead>
            <tr>
              <th>Date/Time (UTC)</th>
              <th>Event</th>
              <th>Visitor’s search</th>
            </tr>
          </thead>
          <tbody>
            {log.interactions.map((row) => (
              <tr key={row.id}>
                <td>{formatLogTimestamp(row.created_at)}</td>
                <td>{EVENT_TYPE_LABELS[row.interaction_type] || row.interaction_type}</td>
                <td>{row.search_location || '—'}</td>
              </tr>
            ))}
            {log.interactions.length === 0 && (
              <tr>
                <td colSpan={3} className="admin-clinics-empty">
                  {loading ? 'Loading activity...' : 'No activity for these filters yet.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {log.total > 0 && (
        <div className="admin-log-panel-actions admin-log-more">
          <p className="admin-log-total">Showing {log.interactions.length} of {log.total} events.</p>
          {hasMore && (
            <button type="button" className="ad-btn ghost" disabled={loading || loadingMore} onClick={loadMore}>
              {loadingMore ? 'Loading…' : `Load ${Math.min(ACTIVITY_PAGE_SIZE, log.total - log.interactions.length)} more`}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
