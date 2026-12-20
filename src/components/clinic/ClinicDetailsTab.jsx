import React, { useEffect } from 'react';
import PlaceDetailsEditor, { PlaceDoctorsEditor } from '../admin/PlaceEditor';
import { api } from '../../api';
import { useAdminPlace } from '../../hooks/useAdminPlace';
import { useNotice } from '../../hooks/useNotice';

/** A clinic's own details, hours and doctors: the admin editors, saving through the clinic API. */
export default function ClinicDetailsTab({ placeId }) {
  const { notice, notify } = useNotice();
  const editor = useAdminPlace({ notify, places: api.clinic });
  const { select, place, loading, error } = editor;

  useEffect(() => {
    select(placeId);
  }, [select, placeId]);

  return (
    <div className="admin-clinic-detail">
      {error && <div className="admin-message admin-message-error">{error.message}</div>}
      {notice && (
        <div className={`admin-message ${notice.isError ? 'admin-message-error' : 'admin-message-ok'}`}>
          {notice.text}
        </div>
      )}
      {loading && !place && <p className="admin-clinics-empty">Loading clinic...</p>}
      {place && (
        <>
          <h2>{place.name}</h2>
          <p className="admin-field-help">
            {place.address}
            {place.phone ? ` · ${place.phone}` : ''}
          </p>
          {place.website && (
            <p className="admin-field-help">
              <a href={place.website} target="_blank" rel="noopener noreferrer">{place.website}</a>
            </p>
          )}
          <PlaceDetailsEditor key={place.id} place={place} editor={editor} />
          <PlaceDoctorsEditor key={`doctors-${place.id}`} place={place} editor={editor} />
        </>
      )}
    </div>
  );
}
