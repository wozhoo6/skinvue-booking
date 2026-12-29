import React, { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPenToSquare, faUserDoctor, faSave } from '@fortawesome/free-solid-svg-icons';
import {
  ALL_DAY_PERIOD,
  DEFAULT_PERIOD,
  EDITOR_DAYS,
  editorDaysToPeriods,
  endOptions,
  periodsToEditorDays,
  sameWeek,
  startOptions,
  validateEditorDays,
} from '../../utils/hoursEditor';
import {
  MAX_LENGTH,
  buildPatch,
  customAvailable,
  doctorVisible,
  fieldError,
  formValues,
  weekSummary,
} from '../../utils/placeFields';
import './PlaceEditor.css';

/**
 * A clinic's custom details, hours and doctors, each with a switch choosing what visitors see.
 * Saving only stores values; the switches apply at once and there is no fallback between sources.
 * Props shared by both editors: `place` (the admin place) and `editor` (useAdminPlace()).
 */

const TEXT_FIELDS = [
  { key: 'name', label: 'Name', placeholder: 'Clinic name' },
  { key: 'address', label: 'Address' },
  { key: 'description', label: 'Description', multiline: true, placeholder: 'A short description of the clinic' },
  { key: 'website', label: 'Website', type: 'url', placeholder: 'https://example.com' },
  { key: 'phone', label: 'Phone', type: 'tel', placeholder: '(555) 123-4567' },
];

const ADDRESS_INPUTS = [
  { key: 'address', label: 'Street', wide: true },
  { key: 'city', label: 'City' },
  { key: 'state', label: 'State' },
  { key: 'zip', label: 'ZIP' },
  { key: 'lat', label: 'Latitude' },
  { key: 'lng', label: 'Longitude' },
];

const SOURCE_OPTIONS = [
  { value: false, text: 'Google' },
  { value: true, text: 'Custom' },
];

const DOCTOR_OPTIONS = [
  { value: 'google', text: 'Google' },
  { value: 'custom', text: 'Custom' },
  { value: 'both', text: 'Both' },
];

/** Choice of what visitors see; clicking applies it immediately. The first option is always available. */
function SourceSwitch({ field, label, options, value, place, editor, hint }) {
  const available = customAvailable(place, field);
  const busy = Boolean(editor.busy?.startsWith('display-'));
  return (
    <div className="pe-switch-wrap">
      <div className="pe-switch" role="group" aria-label={`${label} shown to visitors`}>
        {options.map((option, i) => (
          <button
            key={option.text}
            type="button"
            aria-pressed={value === option.value}
            disabled={busy || (i > 0 && !available)}
            onClick={() => value !== option.value && editor.setDisplay(field, option.value)}
          >
            {option.text}
          </button>
        ))}
      </div>
      {!available && <span className="pe-switch-hint">{hint}</span>}
    </div>
  );
}

function FieldHeader({ field, label, place, editor, hint = 'Save a custom value to switch it on.' }) {
  return (
    <div className="pe-field-head">
      <h4 className="pe-block-title">{label}</h4>
      <SourceSwitch
        field={field}
        label={label}
        options={SOURCE_OPTIONS}
        value={Boolean(place.display?.[field])}
        place={place}
        editor={editor}
        hint={hint}
      />
    </div>
  );
}

function GoogleValue({ field, scraped }) {
  if (field === 'address') {
    const { address, city, state, zip, lat, lng } = scraped || {};
    const lines = [address, [city, state, zip].filter(Boolean).join(', ')];
    if (lat != null && lng != null) lines.push(`${lat}, ${lng}`);
    const filled = lines.filter(Boolean);
    return filled.length ? filled.map((line, i) => <span key={i}>{line}</span>) : <em>Nothing on Google</em>;
  }
  const value = scraped?.[field];
  if (!value) return <em>Nothing on Google</em>;
  if (field === 'website') {
    return (
      <a href={value} target="_blank" rel="noopener noreferrer">{value}</a>
    );
  }
  return <span>{value}</span>;
}

function GoogleHours({ scraped }) {
  const week = weekSummary(scraped?.hours);
  return (
    <div className="pe-google">
      <span className="pe-tag is-google">Google</span>
      {week ? (
        <dl className="pe-google-week">
          {week.map(([day, text]) => (
            <div key={day}>
              <dt>{day}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <span>{scraped?.hours_text || <em>Nothing on Google</em>}</span>
      )}
    </div>
  );
}

function TimeSelect({ value, options, onChange, label }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>
      {options.map(([v, text]) => (
        <option key={v} value={v}>{text}</option>
      ))}
    </select>
  );
}

function HoursEditor({ place, editor }) {
  const initial = periodsToEditorDays(place.manual?.hours);
  const [week, setWeek] = useState(initial.days);
  const [clipped, setClipped] = useState(initial.clipped);
  const [saved, setSaved] = useState(initial.days);
  const [showError, setShowError] = useState(false);
  const busy = editor.busy === 'hours';

  const problem = validateEditorDays(week);
  const dirty = !sameWeek(week, saved);
  const hasManual = (place.manual?.hours || []).length > 0;

  const setDay = (key, periods) => setWeek((w) => ({ ...w, [key]: periods }));
  const setPeriod = (key, index, field, value) =>
    setDay(key, week[key].map((p, i) => (i === index ? { ...p, [field]: value } : p)));
  const addPeriod = (key) => {
    const last = week[key][week[key].length - 1];
    const open = last ? last.close : DEFAULT_PERIOD.open;
    setDay(key, [...week[key], { open, close: open < '17:00' ? '17:00' : '24:00' }]);
  };
  const removePeriod = (key, index) => setDay(key, week[key].filter((_, i) => i !== index));
  const copyMondayToWeekdays = () =>
    setWeek((w) => ({
      ...w,
      Tue: w.Mon.map((p) => ({ ...p })),
      Wed: w.Mon.map((p) => ({ ...p })),
      Thu: w.Mon.map((p) => ({ ...p })),
      Fri: w.Mon.map((p) => ({ ...p })),
    }));

  const save = async (periods) => {
    const updated = await editor.saveHours(periods);
    if (!updated) return;
    const next = periodsToEditorDays(updated.manual?.hours);
    setWeek(next.days);
    setSaved(next.days);
    setClipped(next.clipped);
    setShowError(false);
  };

  const handleSave = () => {
    setShowError(true);
    if (problem) return;
    save(editorDaysToPeriods(week));
  };

  const handleRemove = () => {
    if (!window.confirm('Remove the custom hours for this clinic?')) return;
    save([]);
  };

  const useCustom = Boolean(place.display?.hours);
  const nothingShown = !useCustom && !place.scraped?.hours?.length && !place.scraped?.has_hours;

  return (
    <div className="pe-block">
      <FieldHeader
        field="hours"
        label="Opening hours"
        place={place}
        editor={editor}
        hint="Save at least one opening period to switch it on."
      />
      {nothingShown && (
        <p className="pe-note">
          Visitors see that the clinic hasn’t listed its hours, and booking offers weekdays 8 AM to 6 PM.
        </p>
      )}
      <GoogleHours scraped={place.scraped} />
      <span className="pe-tag is-custom">Custom</span>
      {clipped && (
        <p className="pe-warn">
          Some saved hours run past midnight. This editor can’t show that, so they appear here ending at midnight.
        </p>
      )}

      <div className="pe-hours">
        {EDITOR_DAYS.map(([key, , label]) => {
          const periods = week[key];
          const open = periods.length > 0;
          return (
            <div key={key} className="pe-day">
              <label className="pe-day-toggle">
                <input
                  type="checkbox"
                  checked={open}
                  onChange={(e) => setDay(key, e.target.checked ? [{ ...DEFAULT_PERIOD }] : [])}
                />
                <span>{label}</span>
              </label>

              {open ? (
                <div className="pe-periods">
                  {periods.map((p, i) => (
                    <div key={i} className="pe-period">
                      <TimeSelect
                        value={p.open}
                        options={startOptions(p.open)}
                        onChange={(v) => setPeriod(key, i, 'open', v)}
                        label={`${label} opens`}
                      />
                      <span aria-hidden="true">to</span>
                      <TimeSelect
                        value={p.close}
                        options={endOptions(p.close)}
                        onChange={(v) => setPeriod(key, i, 'close', v)}
                        label={`${label} closes`}
                      />
                      {periods.length > 1 && (
                        <button
                          type="button"
                          className="pe-link is-danger"
                          onClick={() => removePeriod(key, i)}
                          aria-label={`Remove this ${label} period`}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  ))}
                  <div className="pe-period-actions">
                    <button
                      type="button"
                      className="pe-link"
                      onClick={() => addPeriod(key)}
                      disabled={periods[periods.length - 1].close >= '24:00'}
                    >
                      + Split shift
                    </button>
                    <button type="button" className="pe-link" onClick={() => setDay(key, [{ ...ALL_DAY_PERIOD }])}>
                      Open 24 hours
                    </button>
                  </div>
                </div>
              ) : (
                <span className="pe-closed">Closed</span>
              )}
            </div>
          );
        })}
      </div>

      {showError && problem && <p className="pe-error" role="alert">{problem}</p>}

      <div className="pe-actions">
        <button type="button" className="pe-save" onClick={handleSave} disabled={busy || !dirty}>
          <FontAwesomeIcon icon={faSave} /> {busy ? 'Saving...' : 'Save hours'}
        </button>
        {dirty && <span className="pe-unsaved">Unsaved changes</span>}
        <button type="button" className="admin-log-clear-btn pe-btn-inline" onClick={copyMondayToWeekdays} disabled={busy}>
          Copy Monday to Tue–Fri
        </button>
        {hasManual && (
          <button type="button" className="admin-log-clear-btn pe-btn-inline" onClick={handleRemove} disabled={busy}>
            Remove custom hours
          </button>
        )}
      </div>
    </div>
  );
}

/** Name, address, description, website, phone and hours. */
export default function PlaceDetailsEditor({ place, editor }) {
  const [values, setValues] = useState(() => formValues(place));
  const [showErrors, setShowErrors] = useState(false);
  const saving = editor.busy === 'details';

  const patch = buildPatch(place, values);
  const set = (key) => (e) => setValues({ ...values, [key]: e.target.value });

  const handleSave = async (e) => {
    e.preventDefault();
    setShowErrors(true);
    if (Object.keys(patch).some((key) => fieldError(key, values[key]))) return;
    const updated = await editor.saveDetails(patch);
    if (!updated) return;
    setValues(formValues(updated));
    setShowErrors(false);
  };

  const errorFor = (key) => {
    const message = showErrors && fieldError(key, values[key]);
    return message ? <p className="pe-error" role="alert">{message}</p> : null;
  };

  return (
    <div className="admin-form-section pe-section">
      <h3 className="admin-form-section-title">
        <FontAwesomeIcon icon={faPenToSquare} /> Edit details
      </h3>
      <p className="admin-field-help">
        For each field, the switch decides whether visitors see Google’s value or your custom one. Saving only stores
        the custom value. If the chosen source is empty, visitors see nothing, and clearing a saved value switches
        that field back to Google.
      </p>

      <form onSubmit={handleSave} noValidate>
        {TEXT_FIELDS.map(({ key, label, multiline, type = 'text', placeholder }) => (
          <div key={key} className="pe-block pe-field">
            <FieldHeader
              field={key}
              label={label}
              place={place}
              editor={editor}
              hint={key === 'address' ? 'Save all six address values to switch it on.' : undefined}
            />
            <div className="pe-compare">
              <div className="pe-google">
                <span className="pe-tag is-google">Google</span>
                <GoogleValue field={key} scraped={place.scraped} />
              </div>

              <div className="pe-custom admin-form-row">
                <span className="pe-tag is-custom">Custom</span>
                {key === 'address' ? (
                  <>
                    <div className="pe-address">
                      {ADDRESS_INPUTS.map((input) => (
                        <div key={input.key} className={input.wide ? 'is-wide' : undefined}>
                          <label htmlFor={`pe-${input.key}`}>{input.label}</label>
                          <input
                            id={`pe-${input.key}`}
                            type="text"
                            value={values[input.key]}
                            onChange={set(input.key)}
                          />
                          {errorFor(input.key)}
                        </div>
                      ))}
                    </div>
                    <p className="pe-note">
                      To copy from Google Maps, right-click the clinic’s spot and click the two numbers: latitude comes
                      first, then longitude.
                    </p>
                  </>
                ) : (
                  <>
                    {multiline ? (
                      <textarea
                        id={`pe-${key}`}
                        aria-label={`Custom ${label.toLowerCase()}`}
                        rows={4}
                        value={values[key]}
                        placeholder={placeholder}
                        onChange={set(key)}
                      />
                    ) : (
                      <input
                        id={`pe-${key}`}
                        aria-label={`Custom ${label.toLowerCase()}`}
                        type={type}
                        value={values[key]}
                        placeholder={placeholder}
                        onChange={set(key)}
                      />
                    )}
                    {multiline && (
                      <span className="pe-count">{values[key].trim().length} / {MAX_LENGTH.description}</span>
                    )}
                    {errorFor(key)}
                  </>
                )}
              </div>
            </div>
          </div>
        ))}

        <div className="pe-actions pe-save-bar">
          <button type="submit" className="pe-save" disabled={saving || Object.keys(patch).length === 0}>
            <FontAwesomeIcon icon={faSave} /> {saving ? 'Saving...' : 'Save details'}
          </button>
          {Object.keys(patch).length > 0 && <span className="pe-unsaved">Unsaved changes</span>}
        </div>
      </form>

      <HoursEditor place={place} editor={editor} />
    </div>
  );
}

/** The dermatologists shown for a clinic: choose the source, add by hand, remove added ones, hide registry ones. */
export function PlaceDoctorsEditor({ place, editor }) {
  const [name, setName] = useState('');
  const [npi, setNpi] = useState('');
  const busyKey = editor.busy;

  const doctors = place.dermatologists || [];
  const hidden = place.hidden_dermatologists || [];
  const choice = place.display?.doctors || 'google';
  const npiProblem = npi.trim() && !/^\d{10}$/.test(npi.trim()) ? 'An NPI is 10 digits.' : null;

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!name.trim() || npiProblem) return;
    const added = await editor.addDoctor({ name: name.trim(), npi: npi.trim() });
    if (added) {
      setName('');
      setNpi('');
    }
  };

  const handleRemove = (doctor) => {
    const manual = doctor.source === 'manual';
    const question = manual
      ? `Remove ${doctor.name} from this clinic?`
      : `Hide ${doctor.name} from this clinic? You can restore them afterwards.`;
    if (!window.confirm(question)) return;
    editor.removeDoctor(doctor);
  };

  return (
    <div className="admin-dermatologists-panel">
      <h3>
        <FontAwesomeIcon icon={faUserDoctor} /> Dermatologists
      </h3>
      <div className="pe-field-head">
        <p className="admin-field-help">Which doctors visitors see</p>
        <SourceSwitch
          field="doctors"
          label="Doctors"
          options={DOCTOR_OPTIONS}
          value={choice}
          place={place}
          editor={editor}
          hint="Add a doctor to use Custom or Both."
        />
      </div>
      <ul className="admin-dermatologist-list">
        {doctors.map((doctor) => (
          <li key={doctor.id} className="pe-doctor">
            <span className="pe-doctor-info">
              <strong>{doctor.name}</strong>
              <span className="admin-clinic-city pe-doctor-meta">
                {doctor.npi ? `NPI ${doctor.npi}` : 'No NPI'}
                {doctor.source === 'manual' ? ' · Custom' : ` · Registry, ${doctor.confidence} confidence`}
              </span>
              <span className={`pe-tag pe-visibility${doctorVisible(doctor, choice) ? ' is-google' : ''}`}>
                {doctorVisible(doctor, choice) ? 'Shown on public page' : 'Hidden from public page'}
              </span>
            </span>
            <button
              type="button"
              className="pe-link is-danger"
              onClick={() => handleRemove(doctor)}
              disabled={busyKey === `remove-${doctor.id}`}
            >
              {doctor.source === 'manual' ? 'Remove' : 'Hide'}
            </button>
          </li>
        ))}
        {doctors.length === 0 && <li className="admin-clinics-empty">No dermatologists linked.</li>}
      </ul>

      {hidden.length > 0 && (
        <>
          <p className="admin-field-help">Hidden from this clinic</p>
          <ul className="admin-dermatologist-list">
            {hidden.map((doctor) => (
              <li key={doctor.npi} className="pe-doctor">
                <span className="pe-doctor-info">
                  <strong>{doctor.name || 'Unknown name'}</strong>
                  <span className="admin-clinic-city pe-doctor-meta">NPI {doctor.npi}</span>
                </span>
                <button
                  type="button"
                  className="pe-link"
                  onClick={() => editor.restoreDoctor(doctor.npi)}
                  disabled={busyKey === `restore-${doctor.npi}`}
                >
                  Restore
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      <form className="admin-add-dermatologist-form" onSubmit={handleAdd}>
        <input
          placeholder="Doctor’s name"
          value={name}
          maxLength={200}
          onChange={(e) => setName(e.target.value)}
          aria-label="Doctor’s name"
        />
        <input
          placeholder="NPI (optional, 10 digits)"
          value={npi}
          inputMode="numeric"
          maxLength={10}
          onChange={(e) => setNpi(e.target.value)}
          aria-label="NPI (optional)"
        />
        <button type="submit" disabled={busyKey === 'add-doctor' || !name.trim() || Boolean(npiProblem)}>
          Add doctor
        </button>
      </form>
      {npiProblem && <p className="pe-error" role="alert">{npiProblem}</p>}
    </div>
  );
}
