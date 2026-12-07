import React, { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faSave, faClinicMedical, faThumbtack, faSearch, faEyeSlash, faEye } from '@fortawesome/free-solid-svg-icons';
import PlaceDetailsEditor, { PlaceDoctorsEditor } from './PlaceEditor';
import { MATCH_CONFIDENCE_LABELS } from '../../utils/referralReport';

// "Missing" filter for the clinic list, and the badge shown on a row for each thing a clinic still lacks.
const MISSING_FILTER_OPTIONS = [
  ['', 'All clinics'],
  ['any', 'Missing anything'],
  ['hours', 'No opening hours'],
  ['website', 'No website'],
  ['description', 'No description'],
  ['phone', 'No phone'],
  ['dermatologists', 'No dermatologists'],
];

const MISSING_BADGES = [
  ['has_hours', 'No hours'],
  ['has_website', 'No website'],
  ['has_description', 'No description'],
  ['has_phone', 'No phone'],
  ['has_dermatologists', 'No doctors'],
];

/** Pin inputs for each Google address row. Remounted (by key) whenever the saved ranks change. */
function PriorityEditor({ place, editor }) {
  const [inputs, setInputs] = useState(() =>
    Object.fromEntries(
      (place.addresses || []).map((a) => [a.address_id, a.priority_rank == null ? '' : String(a.priority_rank)])
    )
  );

  return (
    <div className="admin-form-section">
      <h3 className="admin-form-section-title">
        <FontAwesomeIcon icon={faThumbtack} /> Search priority (Sponsored)
      </h3>
      <p className="admin-field-help">
        Pinned clinics appear before others in search results and show a "Sponsored" badge.
        1 = shown first, 2 = next, and so on. A clinic can have several Google address rows;
        pinning any one of them pins the clinic.
      </p>
      {(place.addresses || []).map((addr) => {
        const saving = editor.busy === `address-${addr.address_id}`;
        return (
          <div key={addr.address_id} className="admin-form-row-group">
            <div className="admin-form-row">
              <label>
                Address #{addr.address_id}
                {addr.priority_rank ? ` (pinned: ${addr.priority_rank})` : ''}
              </label>
              <input
                type="number"
                min="1"
                step="1"
                placeholder="Not pinned"
                value={inputs[addr.address_id] ?? ''}
                onChange={(e) => setInputs({ ...inputs, [addr.address_id]: e.target.value })}
              />
            </div>
            <div className="admin-form-row">
              <label>&nbsp;</label>
              <div className="admin-log-panel-actions">
                <button
                  type="button"
                  className="admin-new-btn"
                  disabled={saving}
                  onClick={() => editor.pin(addr.address_id, inputs[addr.address_id])}
                >
                  <FontAwesomeIcon icon={faSave} /> Pin
                </button>
                {addr.priority_rank ? (
                  <button
                    type="button"
                    className="admin-log-clear-btn"
                    disabled={saving}
                    onClick={() => editor.unpin(addr.address_id)}
                  >
                    Unpin
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ClinicDetail({ editor }) {
  const { place, busy } = editor;

  const toggleDisabled = () => {
    const disable = !place.is_disabled;
    if (
      disable &&
      !window.confirm(
        `Disable "${place.name}"? It will no longer appear in search, nearby results, ` +
          'clinic pages or booking requests. You can enable it again at any time.'
      )
    ) {
      return;
    }
    editor.setDisabled(disable);
  };

  const priorityKey = (place.addresses || []).map((a) => `${a.address_id}:${a.priority_rank ?? ''}`).join('|');

  return (
    <>
      <h2>
        {place.name}
        {place.is_disabled && <span className="admin-disabled-badge">Disabled</span>}
      </h2>
      <p className="admin-field-help">
        {place.address}
        {place.phone ? ` · ${place.phone}` : ''}
        {place.business_status ? ` · ${place.business_status}` : ''}
      </p>
      {place.website && (
        <p className="admin-field-help">
          <a href={place.website} target="_blank" rel="noopener noreferrer">
            {place.website}
          </a>
        </p>
      )}

      <div className="admin-form-section">
        <h3 className="admin-form-section-title">
          <FontAwesomeIcon icon={place.is_disabled ? faEyeSlash : faEye} /> Public visibility
        </h3>
        <p className="admin-field-help">
          {place.is_disabled
            ? 'This clinic is disabled: it is hidden from search, nearby results, clinic pages and booking requests. Pins, edits and referral history are kept.'
            : 'This clinic is visible on the public site. Disable it to hide it everywhere without deleting anything.'}
        </p>
        <div className="admin-log-panel-actions">
          <button
            type="button"
            className={place.is_disabled ? 'admin-new-btn' : 'admin-log-clear-btn'}
            disabled={busy === 'disabled'}
            onClick={toggleDisabled}
          >
            <FontAwesomeIcon icon={place.is_disabled ? faEye : faEyeSlash} />{' '}
            {place.is_disabled ? 'Enable clinic' : 'Disable clinic'}
          </button>
        </div>
      </div>

      <PriorityEditor key={`${place.id}:${priorityKey}`} place={place} editor={editor} />

      <PlaceDetailsEditor key={place.id} place={place} editor={editor} />

      <div className="admin-dermatologists-panel">
        <h3>
          <FontAwesomeIcon icon={faClinicMedical} /> Registered clinics (for outreach)
        </h3>
        <ul className="admin-dermatologist-list">
          {(place.registered_clinics || []).map((rc) => (
            <li key={rc.clinic_id}>
              <strong>{rc.registered_name}</strong> — NPI {rc.npi}
              {rc.registered_phone ? ` · ${rc.registered_phone}` : ''}
              <br />
              <span className="admin-clinic-city">
                {[rc.registered_address, rc.registered_city, rc.registered_state, rc.registered_zip]
                  .filter(Boolean)
                  .join(', ')}{' '}
                · {MATCH_CONFIDENCE_LABELS[rc.match_confidence] || rc.match_confidence}
              </span>
            </li>
          ))}
          {(place.registered_clinics || []).length === 0 && (
            <li className="admin-clinics-empty">No registered clinic linked.</li>
          )}
        </ul>
      </div>

      <PlaceDoctorsEditor key={`doctors-${place.id}`} place={place} editor={editor} />
    </>
  );
}

/** Clinic List tab. `directory` is useAdminClinics(), `editor` is useAdminPlace(). */
export default function ClinicListTab({ directory, editor }) {
  const { clinics, total, offset, pageSize, loading } = directory;

  return (
    <div className="admin-clinics-grid">
      <div className="admin-clinics-list-panel">
        <div className="admin-panel-header">
          <h2>Clinics ({total})</h2>
        </div>
        <form
          className="admin-add-dermatologist-form"
          onSubmit={(e) => {
            e.preventDefault();
            directory.submitSearch();
          }}
        >
          <input
            placeholder="Search name, city, address or ZIP"
            value={directory.searchText}
            onChange={(e) => directory.setSearchText(e.target.value)}
          />
          <button type="submit" disabled={loading}>
            <FontAwesomeIcon icon={faSearch} /> Search
          </button>
        </form>
        <label className="pe-filter">
          Show
          <select value={directory.missing} onChange={(e) => directory.setMissing(e.target.value)} disabled={loading}>
            {MISSING_FILTER_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <ul className="admin-clinics-list">
          {clinics.map((clinic) => {
            const missing = MISSING_BADGES.filter(([flag]) => clinic[flag] === false);
            const isOpen = !clinic.business_status || !clinic.business_status.startsWith('CLOSED');
            return (
              <li
                key={clinic.id}
                className={`admin-clinic-row ${editor.placeId === clinic.id ? 'admin-clinic-row-active' : ''} ${clinic.is_disabled ? 'admin-clinic-row-disabled' : ''}`}
              >
                <button className="admin-clinic-row-select" onClick={() => editor.select(clinic.id)}>
                  <span
                    className={`admin-status-dot admin-status-${isOpen ? 'active' : 'inactive'}`}
                    title={clinic.business_status || 'Status unknown'}
                  />
                  <span>
                    {clinic.name}
                    {clinic.is_disabled && (
                      <span className="admin-disabled-badge" title="Hidden from the public site">Disabled</span>
                    )}
                    {missing.length > 0 && (
                      <span className="pe-missing">
                        {missing.map(([flag, label]) => (
                          <span key={flag} className="pe-missing-badge">{label}</span>
                        ))}
                      </span>
                    )}
                  </span>
                  {clinic.priority_rank ? (
                    <span className="admin-priority-badge" title="Pinned (search priority)">
                      P{clinic.priority_rank}
                    </span>
                  ) : null}
                  <span className="admin-clinic-city">
                    {[clinic.city, clinic.zip].filter(Boolean).join(' ')}
                    {clinic.referral_count > 0 ? ` · ${clinic.referral_count} events` : ''}
                  </span>
                </button>
              </li>
            );
          })}
          {clinics.length === 0 && (
            <li className="admin-clinics-empty">
              {directory.hasQuery ? 'No clinics match.' : loading ? 'Loading clinics...' : 'No clinics loaded yet.'}
            </li>
          )}
        </ul>
        {total > pageSize && (
          <div className="admin-log-panel-actions">
            <button
              className="admin-new-btn"
              disabled={loading || offset === 0}
              onClick={() => directory.goTo(offset - pageSize)}
            >
              Previous
            </button>
            <span className="admin-log-total">
              {offset + 1}–{Math.min(offset + pageSize, total)} of {total}
            </span>
            <button
              className="admin-new-btn"
              disabled={loading || offset + pageSize >= total}
              onClick={() => directory.goTo(offset + pageSize)}
            >
              Next
            </button>
          </div>
        )}
      </div>

      <div className="admin-clinic-form-panel">
        {!editor.placeId && (
          <p className="admin-clinics-empty">
            Select a clinic to see its details, edit what Google is missing (description, website, phone,
            hours and dermatologists), and set its pin.
          </p>
        )}
        {editor.placeId && editor.loading && !editor.place && <p className="admin-clinics-empty">Loading clinic...</p>}
        {editor.placeId && editor.place && <ClinicDetail editor={editor} />}
      </div>
    </div>
  );
}
