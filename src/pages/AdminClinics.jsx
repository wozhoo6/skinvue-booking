import React, { useCallback, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faSyncAlt, faChartLine, faListUl, faClinicMedical } from '@fortawesome/free-solid-svg-icons';
import AdminShell from '../components/admin/AdminShell';
import ClinicListTab from '../components/admin/ClinicListTab';
import PerformanceTab from '../components/admin/PerformanceTab';
import EventLogTab from '../components/admin/EventLogTab';
import { useAdminClinics } from '../hooks/useAdminClinics';
import { useAdminPlace } from '../hooks/useAdminPlace';
import { useNotice } from '../hooks/useNotice';
import { useReferralPerformance } from '../hooks/useReferralPerformance';
import { useReferralLog } from '../hooks/useReferralLog';
import { useReferredClinics } from '../hooks/useReferredClinics';
import './css/AdminClinics.css';

const ADMIN_TABS = [
  { key: 'clinics', label: 'Clinic List', icon: faClinicMedical },
  { key: 'performance', label: 'Referral Performance', icon: faChartLine },
  { key: 'log', label: 'Referral Event Log', icon: faListUl },
];

function AdminClinicsContent() {
  const [activeTab, setActiveTab] = useState('clinics');
  const { notice, notify } = useNotice();

  const directory = useAdminClinics();
  const editor = useAdminPlace({ notify, onChanged: directory.reload });
  const performance = useReferralPerformance();
  const eventLog = useReferralLog();
  const referred = useReferredClinics();

  const failure = [directory, editor, performance, eventLog].map((h) => h.error).find(Boolean);
  const exportFailure = performance.exportError || eventLog.exportError;
  const errorMessage = (failure || exportFailure)?.message;

  const { reload: reloadDirectory } = directory;
  const { apply: applyPerformance } = performance;
  const { apply: applyLog } = eventLog;
  const { reload: reloadReferred } = referred;
  const refreshAll = useCallback(() => {
    reloadDirectory();
    reloadReferred();
    applyPerformance();
    applyLog();
  }, [reloadDirectory, reloadReferred, applyPerformance, applyLog]);

  return (
    <div className="admin-clinics-container">
      <div className="admin-toolbar">
        <div className="admin-tabs" role="tablist" aria-label="Admin sections">
          {ADMIN_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.key}
              className={`admin-tab ${activeTab === tab.key ? 'admin-tab-active' : ''}`}
              onClick={() => setActiveTab(tab.key)}
            >
              <FontAwesomeIcon icon={tab.icon} /> {tab.label}
            </button>
          ))}
        </div>
        <button type="button" className="admin-refresh-btn" onClick={refreshAll} disabled={directory.loading}>
          <FontAwesomeIcon icon={faSyncAlt} spin={directory.loading} /> Refresh
        </button>
      </div>

      {errorMessage && <div className="admin-message admin-message-error">{errorMessage}</div>}
      {notice && (
        <div className={`admin-message ${notice.isError ? 'admin-message-error' : 'admin-message-ok'}`}>
          {notice.text}
        </div>
      )}

      {activeTab === 'clinics' && <ClinicListTab directory={directory} editor={editor} />}
      {activeTab === 'performance' && <PerformanceTab performance={performance} clinics={referred.clinics} />}
      {activeTab === 'log' && <EventLogTab eventLog={eventLog} clinics={referred.clinics} />}
    </div>
  );
}

function AdminClinics() {
  return (
    <AdminShell title="Clinics" subtitle="Pin clinics to the top of search and see referral reports.">
      <AdminClinicsContent />
    </AdminShell>
  );
}

export default AdminClinics;
