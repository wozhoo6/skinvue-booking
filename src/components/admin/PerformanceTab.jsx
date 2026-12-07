import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faSyncAlt, faChartLine, faFileExport, faFilter } from '@fortawesome/free-solid-svg-icons';
import ReferralFilters, { ReferralStats } from './ReferralFilters';

/** Referral Performance tab. `performance` is useReferralPerformance(); `clinics` are the filter options. */
export default function PerformanceTab({ performance, clinics }) {
  const { summary, loading, exporting, filters, setFilter, clearFilters, apply, exportCsv } = performance;
  const rows = summary?.by_clinic || [];

  return (
    <div className="admin-report-panel">
      <div className="admin-panel-header">
        <h2>
          <FontAwesomeIcon icon={faChartLine} /> Referral Performance
        </h2>
        <div className="admin-log-panel-actions">
          <button className="admin-new-btn" onClick={apply} disabled={loading}>
            <FontAwesomeIcon icon={loading ? faSyncAlt : faFilter} spin={loading} /> Apply Filters
          </button>
          <button className="admin-new-btn" onClick={exportCsv} disabled={exporting}>
            <FontAwesomeIcon icon={exporting ? faSyncAlt : faFileExport} spin={exporting} /> Export CSV
          </button>
        </div>
      </div>
      <p className="admin-report-subtext">
        Referral performance grouped by clinic — totals plus a breakdown by event type — built
        from the same referral event data as the Event Log tab. Filterable by clinic, location,
        event type, and date range; the export always matches whatever is currently filtered.
      </p>

      {summary && <ReferralStats totals={summary.totals} showBookings />}

      <ReferralFilters filters={filters} setFilter={setFilter} onClear={clearFilters} clinics={clinics} />

      <div className="admin-report-table-wrap">
        <table className="admin-report-table">
          <thead>
            <tr>
              <th>Clinic</th>
              <th>Views</th>
              <th>Phone</th>
              <th>Website</th>
              <th>Appointment</th>
              <th>Booking Requests</th>
              <th>Map</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.clinic_id}>
                <td>{row.clinic_name}</td>
                <td>{row.CLINIC_VIEWED || 0}</td>
                <td>{row.PHONE_CLICKED || 0}</td>
                <td>{row.WEBSITE_CLICKED || 0}</td>
                <td>{row.APPOINTMENT_CLICKED || 0}</td>
                <td>{row.BOOKING_REQUESTED || 0}</td>
                <td>{row.MAP_CLICKED || 0}</td>
                <td className="admin-report-total-cell">{row.total}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={8} className="admin-clinics-empty">
                  No clinic interactions match the current filters yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
