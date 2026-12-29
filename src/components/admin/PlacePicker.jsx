import React, { useEffect, useState } from 'react';
import { api } from '../../api';
import { Icon } from '../Icons';
import { useRequestGuard } from '../../hooks/useRequestGuard';

/**
 * Chooses clinics from the directory. `value` is a list of { id, name }; the chosen ones show as removable chips.
 * Typing searches the directory once typing pauses, and clicking a result adds it.
 */
export default function PlacePicker({ value, onChange }) {
  const guard = useRequestGuard();
  const [text, setText] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const term = text.trim();
    if (term.length < 2) {
      setResults([]);
      return undefined;
    }
    const timer = setTimeout(() => {
      const id = guard.next();
      setSearching(true);
      setFailed(false);
      api.admin.places
        .list({ search: term, limit: 8 })
        .then((res) => guard.isCurrent(id) && setResults(res?.clinics || []))
        .catch(() => guard.isCurrent(id) && setFailed(true))
        .finally(() => guard.isCurrent(id) && setSearching(false));
    }, 300);
    return () => clearTimeout(timer);
  }, [text, guard]);

  const chosen = new Set(value.map((p) => p.id));
  const add = (clinic) => {
    onChange([...value, { id: clinic.id, name: clinic.name }]);
    setText('');
  };

  return (
    <div className="ad-picker">
      {value.length > 0 && (
        <ul className="ad-picker-chosen">
          {value.map((place) => (
            <li key={place.id}>
              <span>{place.name}</span>
              <button
                type="button"
                aria-label={`Remove ${place.name}`}
                onClick={() => onChange(value.filter((p) => p.id !== place.id))}
              >
                <Icon name="close" size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <label className="ad-search">
        <Icon name="search" size={18} />
        <input
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Search clinics by name or city"
          aria-label="Search clinics to link"
        />
      </label>

      {failed && <p className="ad-hint">Couldn’t search the clinics. Try again.</p>}
      {searching && <p className="ad-hint">Searching…</p>}
      {results.length > 0 && (
        <ul className="ad-picker-results">
          {results.map((clinic) => (
            <li key={clinic.id}>
              <button type="button" disabled={chosen.has(clinic.id)} onClick={() => add(clinic)}>
                <b>{clinic.name}</b>
                <small>{[clinic.city, clinic.zip].filter(Boolean).join(' ')}</small>
                {chosen.has(clinic.id) && <small>Added</small>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
