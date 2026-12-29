import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import AdminShell, { formatTimestamp } from '../components/admin/AdminShell';
import PlacePicker from '../components/admin/PlacePicker';
import { Icon } from '../components/Icons';
import { api } from '../api';
import { useAdminAccounts } from '../hooks/useAdminAccounts';
import { ErrorNote } from './AdminRequests';

const ROLE_LABELS = { admin: 'Admin', clinic: 'Clinic' };
const STATUS_LABELS = { pending: 'Invited', active: 'Active', suspended: 'Suspended' };
const STATUS_CLASS = { pending: '', active: 'is-good', suspended: 'is-bad' };

/** The names of the clinics already linked to an account (the list only carries their ids). */
function useLinkedPlaces(ids) {
  const [places, setPlaces] = useState(null); // null while loading
  useEffect(() => {
    let current = true;
    Promise.all(
      ids.map((id) =>
        api.admin.places.get(id).then(
          (place) => ({ id, name: place?.name || id }),
          () => ({ id, name: id })
        )
      )
    ).then((list) => current && setPlaces(list));
    return () => {
      current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids.join('|')]);
  return places;
}

/** Invite someone (account is null) or change an existing account. */
function AccountSheet({ account, onClose, onInvite, onUpdate }) {
  const editing = Boolean(account);
  const linked = useLinkedPlaces(editing ? account.place_ids : []);
  const [name, setName] = useState(account?.name || '');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('clinic');
  const [places, setPlaces] = useState(null); // null until the user edits them
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const isClinic = editing ? account.role === 'clinic' : role === 'clinic';
  const chosen = places ?? linked ?? [];
  const canSave =
    name.trim() && (editing || email.trim()) && (!isClinic || chosen.length > 0) && (!editing || linked !== null);

  const submit = async (e) => {
    e.preventDefault();
    if (!canSave || saving) return;
    setSaving(true);
    setMessage(null);
    const placeIds = chosen.map((p) => p.id);
    const result = editing
      ? await onUpdate(account.id, { name: name.trim(), ...(isClinic ? { placeIds } : {}) })
      : await onInvite({ name: name.trim(), email: email.trim(), role, ...(isClinic ? { placeIds } : {}) });
    setSaving(false);
    if (result.ok) onClose();
    else setMessage(result.message);
  };

  return createPortal(
    <div className="ad-sheet-overlay" onClick={onClose}>
      <form
        className="ad-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ad-account-title"
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
      >
        <button type="button" className="ad-sheet-close" onClick={onClose} aria-label="Close">
          <Icon name="close" />
        </button>

        <div className="ad-sheet-head">
          <h2 id="ad-account-title">{editing ? 'Edit account' : 'Invite someone'}</h2>
          <p className="ad-muted">
            {editing
              ? account.email
              : 'They sign in with the Google account for this email. The account turns active on their first sign-in.'}
          </p>
        </div>

        <div className="ad-sheet-body ad-form">
          <label className="ad-field">
            <span>Name</span>
            <input className="ad-input" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} autoFocus />
          </label>

          {!editing && (
            <>
              <label className="ad-field">
                <span>Google email</span>
                <input
                  className="ad-input"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  maxLength={190}
                  autoComplete="off"
                />
              </label>
              <label className="ad-field">
                <span>Role</span>
                <select className="ad-input" value={role} onChange={(e) => setRole(e.target.value)}>
                  <option value="clinic">Clinic — manages its own clinics</option>
                  <option value="admin">Admin — full access</option>
                </select>
              </label>
            </>
          )}

          {isClinic && (
            <div className="ad-field">
              <span>Clinics they can manage</span>
              {editing && linked === null ? (
                <p className="ad-hint">Loading their clinics…</p>
              ) : (
                <PlacePicker value={chosen} onChange={setPlaces} />
              )}
            </div>
          )}

          <ErrorNote message={message} />
        </div>

        <div className="ad-sheet-foot">
          <button type="button" className="ad-btn ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="ad-btn primary" disabled={!canSave || saving}>
            {saving ? 'Saving…' : editing ? 'Save' : 'Send invite'}
          </button>
        </div>
      </form>
    </div>,
    document.body
  );
}

function AccountsTable({ accounts, emptyText, busyId, onEdit, onToggle }) {
  if (accounts.length === 0) return <p className="ad-empty">{emptyText}</p>;
  return (
    <div className="ad-table ad-acct-table" role="table" aria-label="Accounts">
      <div className="ad-acct-row ad-th" role="row">
        <span role="columnheader">Person</span>
        <span role="columnheader">Role</span>
        <span role="columnheader">Status</span>
        <span role="columnheader">Last sign-in</span>
        <span role="columnheader" />
      </div>
      {accounts.map((a) => (
        <div key={a.id} className="ad-acct-row ad-acct-data" role="row">
          <span role="cell" className="ad-acct-person">
            <b>{a.name}</b>
            <small>{a.email}</small>
          </span>
          <span role="cell">
            {ROLE_LABELS[a.role] || a.role}
            {a.role === 'clinic' && <small>{a.place_ids.length} clinic{a.place_ids.length === 1 ? '' : 's'}</small>}
          </span>
          <span role="cell">
            <span className={`ad-chip ${STATUS_CLASS[a.status] || ''}`}>{STATUS_LABELS[a.status] || a.status}</span>
          </span>
          <span role="cell" className="ad-muted">{a.last_login_at ? formatTimestamp(a.last_login_at) : 'Never'}</span>
          <span role="cell" className="ad-acct-actions">
            <button type="button" className="ad-btn ghost" onClick={() => onEdit(a)}>Edit</button>
            <button type="button" className="ad-btn ghost" disabled={busyId === a.id} onClick={() => onToggle(a)}>
              {a.status === 'suspended' ? 'Activate' : 'Suspend'}
            </button>
          </span>
        </div>
      ))}
    </div>
  );
}

function AccountsContent({ accountsState, sheet, setSheet }) {
  const { accounts, total, page, setPage, pageSize, loading, error, update } = accountsState;
  const [busyId, setBusyId] = useState(null);
  const [toggleError, setToggleError] = useState(null);

  const toggle = async (account) => {
    setBusyId(account.id);
    setToggleError(null);
    const result = await update(account.id, { status: account.status === 'suspended' ? 'active' : 'suspended' });
    setBusyId(null);
    if (!result.ok) setToggleError(result.message);
  };

  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const emptyText = loading ? 'Loading accounts...' : 'No one has been invited yet.';

  return (
    <>
      <ErrorNote message={error || toggleError} />
      <section className="ad-card ad-table-card">
        <AccountsTable accounts={accounts} emptyText={emptyText} busyId={busyId} onEdit={setSheet} onToggle={toggle} />
        {total > pageSize && (
          <div className="ad-pager">
            <button type="button" className="ad-btn ghost" disabled={loading || page === 0} onClick={() => setPage(page - 1)}>
              Previous
            </button>
            <span className="ad-muted">
              {page * pageSize + 1}–{Math.min((page + 1) * pageSize, total)} of {total}
            </span>
            <button type="button" className="ad-btn ghost" disabled={loading || page + 1 >= pageCount} onClick={() => setPage(page + 1)}>
              Next
            </button>
          </div>
        )}
      </section>
    </>
  );
}

function AdminAccounts() {
  const accountsState = useAdminAccounts();
  const [sheet, setSheet] = useState(null); // 'invite', an account, or null

  return (
    <AdminShell
      title="Accounts"
      subtitle="Invite admins and partnered clinics. They sign in with Google, and you can suspend an account at any time."
      actions={
        <button type="button" className="ad-btn primary" onClick={() => setSheet('invite')}>
          Invite someone
        </button>
      }
    >
      <AccountsContent accountsState={accountsState} sheet={sheet} setSheet={setSheet} />
      {sheet && (
        <AccountSheet
          account={sheet === 'invite' ? null : sheet}
          onClose={() => setSheet(null)}
          onInvite={accountsState.invite}
          onUpdate={accountsState.update}
        />
      )}
    </AdminShell>
  );
}

export default AdminAccounts;
