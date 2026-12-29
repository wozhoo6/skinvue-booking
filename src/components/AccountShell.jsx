import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { isUnauthorized, ApiError } from '../api';
import { useAuthSession } from '../hooks/useAuthSession';
import { Icon, LogoMark } from './Icons';
import './admin/admin.css';

/**
 * The page frame for a signed-in area (admin or clinic): the sign-in card until the right kind of account
 * is signed in, then the header, nav and page. The admin area also offers the admin key; clinics use Google only.
 */
const AREAS = {
  admin: {
    brand: 'Admin',
    gateTitle: 'Admin Dashboard',
    gateText: 'Enter your admin API key to continue.',
    keyLogin: true,
    home: '/admin',
    other: { to: '/clinic', label: 'Clinics sign in here' },
    nav: [
      { to: '/admin', label: 'Dashboard', icon: 'dashboard', end: true },
      { to: '/admin/requests', label: 'Requests', icon: 'calendar' },
      { to: '/admin/clinics', label: 'Clinics', icon: 'pin' },
      { to: '/admin/accounts', label: 'Accounts', icon: 'user' },
    ],
  },
  clinic: {
    brand: 'Clinic',
    gateTitle: 'Clinic Dashboard',
    gateText: 'Sign in with the Google account your clinic was invited with.',
    keyLogin: false,
    home: '/clinic',
    other: { to: '/admin', label: 'Admin sign in' },
    nav: [],
  },
};

function signInErrorMessage(error) {
  if (!error) return null;
  if (isUnauthorized(error)) return 'That admin key isn’t valid.';
  if (error instanceof ApiError || error?.name?.startsWith('AuthApi')) return error.message;
  return 'Couldn’t reach the server.';
}

function GoogleLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z" />
      <path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
    </svg>
  );
}

function GateCard({ area, children }) {
  return (
    <div className="ad-gate">
      <div className="ad-gate-card">
        <span className="ad-gate-logo"><LogoMark /></span>
        <h1>{area.gateTitle}</h1>
        {children}
        <Link to="/" className="ad-gate-back">Back to skinvue</Link>
      </div>
    </div>
  );
}

function SignInGate({ area, auth }) {
  const [key, setKey] = useState('');
  const { signIn, signInWithGoogle, googleEnabled, signingIn } = auth;
  const error = signInErrorMessage(auth.error);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = key.trim();
    if (trimmed) signIn(trimmed);
  };

  return (
    <GateCard area={area}>
      <p>{area.gateText}</p>

      {area.keyLogin && (
        <form className="ad-gate-form" onSubmit={handleSubmit}>
          <label className="ad-field">
            <span>Admin API Key</span>
            <div className="ad-input-icon">
              <Icon name="key" size={18} />
              <input
                type="password"
                autoComplete="current-password"
                autoFocus
                value={key}
                onChange={(e) => setKey(e.target.value)}
                placeholder="Paste your key"
                aria-invalid={Boolean(error)}
              />
            </div>
          </label>
          <button type="submit" className="ad-btn primary block" disabled={!key.trim() || signingIn}>
            {signingIn ? 'Checking...' : 'Continue'}
          </button>
        </form>
      )}

      {error && (
        <p className="ad-alert" role="alert">
          <Icon name="alert" size={18} /> <span>{error}</span>
        </p>
      )}

      {googleEnabled ? (
        <>
          {area.keyLogin && <div className="ad-gate-or" role="separator"><span>or</span></div>}
          <button type="button" className="ad-btn ghost block" onClick={signInWithGoogle} disabled={signingIn}>
            <GoogleLogo /> Continue with Google
          </button>
        </>
      ) : (
        !area.keyLogin && <p className="ad-alert" role="alert"><Icon name="alert" size={18} /> <span>Google sign-in isn’t set up yet.</span></p>
      )}
    </GateCard>
  );
}

function WrongArea({ area, auth }) {
  return (
    <GateCard area={area}>
      <p>
        You’re signed in as {auth.account.email || 'an'} {auth.wrongRole} account, which can’t open this area.
      </p>
      <Link to={area.other.to} className="ad-btn primary block">Go to the {auth.wrongRole} area</Link>
      <button type="button" className="ad-btn ghost block" onClick={auth.signOut}>Sign out</button>
    </GateCard>
  );
}

function AccountShell({ role, title, subtitle, actions, children }) {
  const area = AREAS[role];
  const auth = useAuthSession(role);

  if (auth.checking) {
    return <GateCard area={area}><p>Checking your account…</p></GateCard>;
  }
  if (auth.wrongRole) return <WrongArea area={area} auth={auth} />;
  if (!auth.isSignedIn) return <SignInGate area={area} auth={auth} />;

  return (
    <div className="ad-shell">
      <header className="ad-topbar">
        <div className="ad-topbar-inner">
          <Link to={area.home} className="ad-brand">
            <LogoMark />
            <span>skinvue <em>{area.brand}</em></span>
          </Link>
          <nav className="ad-nav" aria-label={area.brand}>
            {area.nav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `ad-nav-link${isActive ? ' is-active' : ''}`}
              >
                <Icon name={item.icon} size={18} /> {item.label}
              </NavLink>
            ))}
          </nav>
          <button type="button" className="ad-signout" onClick={auth.signOut}>
            Sign Out
          </button>
        </div>
      </header>

      <main className="ad-main">
        {(title || actions) && (
          <div className="ad-page-head">
            <div>
              {title && <h1 className="ad-page-title">{title}</h1>}
              {subtitle && <p className="ad-page-subtitle">{subtitle}</p>}
            </div>
            {actions && <div className="ad-page-actions">{actions}</div>}
          </div>
        )}
        {children}
      </main>
    </div>
  );
}

export default AccountShell;
