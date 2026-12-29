import React, { useState } from 'react';
import AccountShell from '../components/AccountShell';
import ClinicActivityTab from '../components/clinic/ClinicActivityTab';
import ClinicDetailsTab from '../components/clinic/ClinicDetailsTab';
import ClinicPhotosTab from '../components/clinic/ClinicPhotosTab';
import { RequestsPanel } from './AdminRequests';
import { useClinicPlaces } from '../hooks/useClinicPlaces';
import '../components/clinic/clinic.css';
import './css/AdminClinics.css';

const TABS = [
  { key: 'details', label: 'Details' },
  { key: 'photos', label: 'Photos' },
  { key: 'requests', label: 'Requests' },
  { key: 'activity', label: 'Activity' },
];

function ClinicContent() {
  const { data, loading, error } = useClinicPlaces();
  const [picked, setPicked] = useState('');
  const [tab, setTab] = useState('details');

  const places = data?.places || [];
  const placeId = picked || places[0]?.place_id || '';

  if (error) return <div className="admin-message admin-message-error">{error.message}</div>;
  if (loading) return <p className="ad-empty">Loading your clinics...</p>;
  if (places.length === 0) {
    return <p className="ad-empty">No clinics are linked to your account yet. Ask an admin to link your clinic.</p>;
  }

  return (
    <div className="admin-clinics-container">
      {places.length > 1 && (
        <label className="cl-place-picker">
          Clinic
          <select value={placeId} onChange={(e) => setPicked(e.target.value)} aria-label="Choose a clinic">
            {places.map((p) => (
              <option key={p.place_id} value={p.place_id}>
                {[p.place_name, p.city].filter(Boolean).join(' — ')}
              </option>
            ))}
          </select>
        </label>
      )}

      <div className="admin-toolbar">
        <div className="admin-tabs" role="tablist" aria-label="Clinic sections">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              className={`admin-tab ${tab === t.key ? 'admin-tab-active' : ''}`}
              onClick={() => setTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* keyed by clinic, so each tab starts fresh when another clinic is chosen */}
      <div key={placeId}>
        {tab === 'details' && <ClinicDetailsTab placeId={placeId} />}
        {tab === 'photos' && <ClinicPhotosTab placeId={placeId} />}
        {tab === 'requests' && <RequestsPanel area="clinic" placeId={placeId} />}
        {tab === 'activity' && <ClinicActivityTab placeId={placeId} />}
      </div>
    </div>
  );
}

export default function ClinicDashboard() {
  return (
    <AccountShell
      role="clinic"
      title="Your clinic"
      subtitle="Keep your details and photos up to date, and see the requests and activity for your clinic."
    >
      <ClinicContent />
    </AccountShell>
  );
}
