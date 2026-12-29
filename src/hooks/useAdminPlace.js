import { useCallback, useRef, useState } from 'react';
import { api } from '../api';
import { useRequestGuard } from './useRequestGuard';

/**
 * The clinic selected in the admin directory, and every edit to it (pin, enable/disable, details,
 * hours, doctors, which values visitors see). Edits replace `place` with the refreshed copy the API returns, report the
 * outcome through notify(text, isError) and call onChanged() so the list can refresh.
 * `busy` names the edit in flight: 'disabled', 'details', 'hours', 'add-doctor', `display-${field}`,
 * `address-${id}`, `remove-${doctorId}` or `restore-${npi}`. `places` is the API to call: api.admin.places, or api.clinic for a clinic's own
 * editor (same calls, same refreshed clinic; pin and disable are admin-only). Edit functions resolve to a truthy value, or null on failure.
 */
export function useAdminPlace({ notify, onChanged, places = api.admin.places } = {}) {
  const guard = useRequestGuard();
  const selected = useRef(null);
  const [placeId, setPlaceId] = useState(null);
  const [place, setPlace] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(null);

  const select = useCallback(
    async (id) => {
      const requestId = guard.next();
      selected.current = id;
      setPlaceId(id);
      setLoading(true);
      setError(null);
      try {
        const loaded = await places.get(id);
        if (guard.isCurrent(requestId)) setPlace(loaded);
      } catch (err) {
        if (!guard.isCurrent(requestId)) return;
        setPlace(null);
        setError(err);
      } finally {
        if (guard.isCurrent(requestId)) setLoading(false);
      }
    },
    [guard, places]
  );

  // `job(id)` resolves to the refreshed place, or with refetch the place is loaded again afterwards.
  const run = useCallback(
    async (key, job, okText, failText, { refetch = false } = {}) => {
      const target = selected.current;
      setBusy(key);
      try {
        const result = await job(target);
        if (selected.current === target) {
          if (refetch) await select(target);
          else setPlace(result);
        }
        onChanged?.();
        notify?.(okText);
        return refetch ? true : result;
      } catch (err) {
        notify?.(err?.message || failText, true);
        return null;
      } finally {
        setBusy(null);
      }
    },
    [select, notify, onChanged]
  );

  const saveDetails = useCallback(
    (patch) => run('details', (id) => places.update(id, patch), 'Clinic details saved.', 'Failed to save the clinic details.'),
    [run, places]
  );

  const saveHours = useCallback(
    (periods) =>
      run(
        'hours',
        (id) => places.setHours(id, periods),
        periods.length ? 'Hours saved.' : 'Custom hours removed.',
        'Failed to save the hours.'
      ),
    [run, places]
  );

  // field: name | address | description | website | phone | hours (true = custom) or doctors ('google' | 'custom' | 'both').
  const setDisplay = useCallback(
    (field, value) =>
      run(
        `display-${field}`,
        (id) => places.setDisplay(id, { [field]: value }),
        'Display updated.',
        'Failed to update what visitors see.'
      ),
    [run, places]
  );

  const setDisabled = useCallback(
    (disabled) =>
      run(
        'disabled',
        (id) => places.setDisabled(id, disabled),
        disabled ? 'Clinic disabled. It is hidden from the public site.' : 'Clinic enabled. It is visible again.',
        'Failed to update the clinic.'
      ),
    [run, places]
  );

  const addDoctor = useCallback(
    ({ name, npi }) =>
      run('add-doctor', (id) => places.linkDermatologist(id, { name, npi }), 'Dermatologist added.', 'Failed to add the dermatologist.'),
    [run, places]
  );

  // A manual doctor is removed (by link id); a registry one is hidden (by NPI).
  const removeDoctor = useCallback(
    (doctor) => {
      const manual = doctor.source === 'manual';
      return run(
        `remove-${doctor.id}`,
        (id) => places.unlinkDermatologist(id, manual ? { linkId: doctor.link_id } : { npi: doctor.npi }),
        manual ? 'Dermatologist removed.' : 'Dermatologist hidden.',
        'Failed to update the dermatologist.'
      );
    },
    [run, places]
  );

  const restoreDoctor = useCallback(
    (npi) =>
      run(`restore-${npi}`, (id) => places.unhideDermatologist(id, npi), 'Dermatologist restored.', 'Failed to restore the dermatologist.'),
    [run, places]
  );

  const pin = useCallback(
    (addressId, rawRank) => {
      const rank = parseInt(rawRank, 10);
      if (!Number.isInteger(rank) || rank < 1) {
        notify?.('Priority must be a whole number, 1 or higher (1 = shown first).', true);
        return Promise.resolve(null);
      }
      return run(
        `address-${addressId}`,
        () => places.setPriority({ addressId, priorityRank: rank }),
        `Pinned with priority ${rank}.`,
        'Failed to save the priority.',
        { refetch: true }
      );
    },
    [run, places, notify]
  );

  const unpin = useCallback(
    (addressId) =>
      run(`address-${addressId}`, () => places.clearPriority(addressId), 'Pin removed.', 'Failed to remove the pin.', {
        refetch: true,
      }),
    [run, places]
  );

  return {
    placeId,
    place,
    loading,
    error,
    busy,
    select,
    saveDetails,
    saveHours,
    setDisplay,
    setDisabled,
    addDoctor,
    removeDoctor,
    restoreDoctor,
    pin,
    unpin,
  };
}
