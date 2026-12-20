import React, { useRef, useState } from 'react';
import { Icon } from '../Icons';
import { MEDIA_MAX_FILES, useClinicMedia } from '../../hooks/useClinicMedia';
import './clinic.css';

const sizeLabel = (bytes) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`);

/** The clinic's photos: upload (JPG, PNG or WebP up to 5 MB, 20 per clinic) and delete. */
export default function ClinicPhotosTab({ placeId }) {
  const { media, loading, error, busy, upload, remove } = useClinicMedia(placeId);
  const input = useRef(null);
  const [message, setMessage] = useState(null);

  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // so choosing the same file again still fires
    if (!file) return;
    const result = await upload(file);
    setMessage(result.ok ? null : result.message);
  };

  const drop = async (photo) => {
    if (!window.confirm(`Delete "${photo.file_name}"? This can’t be undone.`)) return;
    const result = await remove(photo.id);
    setMessage(result.ok ? null : result.message);
  };

  const failure = message || error;

  return (
    <section className="ad-card cl-photos">
      <div className="ad-card-head">
        <h2>Photos <span className="ad-muted">{media.length} of {MEDIA_MAX_FILES}</span></h2>
        <button type="button" className="ad-btn primary" disabled={busy} onClick={() => input.current?.click()}>
          {busy ? 'Working…' : 'Add a photo'}
        </button>
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={pick} />
      </div>
      <p className="ad-hint">JPG, PNG or WebP, up to 5 MB each.</p>

      {failure && (
        <p className="ad-alert" role="alert">
          <Icon name="alert" size={18} /> <span>{failure}</span>
        </p>
      )}

      {media.length === 0 ? (
        <p className="ad-empty">{loading ? 'Loading photos...' : 'No photos yet.'}</p>
      ) : (
        <ul className="cl-photo-grid">
          {media.map((photo) => (
            <li key={photo.id} className="cl-photo">
              {photo.url ? <img src={photo.url} alt={photo.file_name} loading="lazy" /> : <span className="cl-photo-none">No preview</span>}
              <div className="cl-photo-info">
                <span title={photo.file_name}>{photo.file_name}</span>
                <small>{sizeLabel(photo.size_bytes)}</small>
              </div>
              <button type="button" className="ad-btn ghost" disabled={busy} onClick={() => drop(photo)}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
