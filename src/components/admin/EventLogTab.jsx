import React, { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faSyncAlt, faListUl, faFileExport, faFilter, faChevronDown } from '@fortawesome/free-solid-svg-icons';
import ReferralFilters, { ReferralStats } from './ReferralFilters';
import {
  EVENT_TYPE_FILTER_OPTIONS,
  EVENT_TYPE_LABELS,
  MATCH_CONFIDENCE_LABELS,
  formatLogTimestamp,
  groupInteractionsByClinic,
} from '../../utils/referralReport';

const NO_EVENTS_TEXT =
  'No matching referral events yet. Try the referral flow on the website, or adjust the filters above.';

/** Referral Event Log tab. `eventLog` is useReferralLog(); `clinics` are the filter options. */
export default function EventLogTab({ eventLog, clinics }) {
  const { summary, log, loading, loadingMore, hasMore, pageSize, exporting, filters, setFilter, clearFilters } = eventLog;
  // 'clinic' groups events per clinic with an expandable list; 'date' is the flat, newest-first table.
  const [view, setView] = useState('clinic');
  const [expanded, setExpanded] = useState(() => new Set());

  const toggleGroup = (key) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const rows = log?.interactions || [];
  const isEmpty = rows.length === 0 && !loading;

  return (
    <div className="admin-report-panel admin-log-panel">
      <div className="admin-panel-header">
        <h2>
          <FontAwesomeIcon icon={faListUl} /> Referral Event Log
        </h2>
        <div className="admin-log-panel-actions">
          <button className="admin-new-btn" onClick={eventLog.apply} disabled={loading}>
            <FontAwesomeIcon icon={loading ? faSyncAlt : faFilter} spin={loading} /> Apply Filters
          </button>
          <button className="admin-new-btn" onClick={eventLog.exportCsv} disabled={exporting}>
            <FontAwesomeIcon icon={exporting ? faSyncAlt : faFileExport} spin={exporting} /> Export CSV
          </button>
        </div>
      </div>
      <p className="admin-report-subtext">
        Every recorded click/intent event — website visits, phone calls, and appointment
        requests — one row per event, plus summary totals for the current filters. Filterable by
        clinic and location (required); event type and date range narrow it further. The CSV
        export always matches whatever filters are applied here, not just what's on screen.
      </p>

      <div className="admin-log-view-toggle" role="group" aria-label="Referral event log view">
        <button
          type="button"
          className={`admin-log-view-btn${view === 'clinic' ? ' active' : ''}`}
          onClick={() => setView('clinic')}
        >
          Group by Clinic
        </button>
        <button
          type="button"
          className={`admin-log-view-btn${view === 'date' ? ' active' : ''}`}
          onClick={() => setView('date')}
        >
          Order by Date
        </button>
      </div>

      {summary && <ReferralStats totals={summary.totals} />}

      <ReferralFilters filters={filters} setFilter={setFilter} onClear={clearFilters} clinics={clinics} />

      {view === 'clinic' ? (
        <div className="admin-log-grouped">
          {groupInteractionsByClinic(rows).map((group) => {
            const isOpen = expanded.has(group.key);
            return (
              <div key={group.key} className="admin-log-clinic-group">
                <button
                  type="button"
                  className="admin-log-clinic-group-header"
                  onClick={() => toggleGroup(group.key)}
                  aria-expanded={isOpen}
                >
                  <div className="admin-log-clinic-group-heading">
                    <span className="admin-log-clinic-group-name">{group.clinicName}</span>
                    {group.clinicLocation && (
                      <span className="admin-log-clinic-group-location">{group.clinicLocation}</span>
                    )}
                  </div>
                  <div className="admin-log-clinic-group-meta">
                    <span className="admin-log-clinic-group-total">
                      {group.total} event{group.total === 1 ? '' : 's'}
                    </span>
                    <FontAwesomeIcon icon={faChevronDown} className={`admin-log-chevron${isOpen ? ' open' : ''}`} />
                  </div>
                </button>

                <div className="admin-log-clinic-group-breakdown">
                  {EVENT_TYPE_FILTER_OPTIONS.filter(([value]) => value && group.byType[value]).map(([value, label]) => (
                    <span key={value} className="admin-log-breakdown-pill">
                      {label}: {group.byType[value]}
                    </span>
                  ))}
                </div>

                {isOpen && (
                  <div className="admin-report-table-wrap admin-log-clinic-group-table">
                    <table className="admin-report-table">
                      <thead>
                        <tr>
                          <th>Date/Time (UTC)</th>
                          <th>Event Type</th>
                        </tr>
                      </thead>
                      <tbody>
                        {group.events.map((row) => (
                          <tr key={row.id}>
                            <td>{formatLogTimestamp(row.created_at)}</td>
                            <td>{EVENT_TYPE_LABELS[row.interaction_type] || row.interaction_type}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
          {isEmpty && <p className="admin-clinics-empty">{NO_EVENTS_TEXT}</p>}
        </div>
      ) : (
        <div className="admin-report-table-wrap">
          <table className="admin-report-table">
            <thead>
              <tr>
                <th>Date/Time (UTC)</th>
                <th>Clinic</th>
                <th>Location</th>
                <th>Event Type</th>
                <th>Match Confidence</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>{formatLogTimestamp(row.created_at)}</td>
                  <td>{row.clinic_name || '—'}</td>
                  <td>{row.clinic_city || row.search_location || '—'}</td>
                  <td>{EVENT_TYPE_LABELS[row.interaction_type] || row.interaction_type}</td>
                  <td>{MATCH_CONFIDENCE_LABELS[row.match_confidence] || row.match_confidence || '—'}</td>
                </tr>
              ))}
              {isEmpty && (
                <tr>
                  <td colSpan={5} className="admin-clinics-empty">{NO_EVENTS_TEXT}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {log && (
        <div className="admin-log-panel-actions admin-log-more">
          <p className="admin-log-total">
            Showing {rows.length} of {log.total} matching event{log.total === 1 ? '' : 's'}.
            {view === 'clinic' && hasMore && <> The per-clinic counts above only include the events shown so far.</>}
          </p>
          {hasMore && (
            <button type="button" className="admin-new-btn" disabled={loading || loadingMore} onClick={eventLog.loadMore}>
              {loadingMore ? 'Loading…' : `Load ${Math.min(pageSize, log.total - rows.length)} more`}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
