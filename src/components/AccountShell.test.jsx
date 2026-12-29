import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.stubEnv('VITE_API_URL', 'https://api.test');
vi.stubEnv('VITE_SUPABASE_URL', 'https://proj.supabase.test');
vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'public-key');

const { default: AccountShell } = await import('./AccountShell');
const { rememberAccount } = await import('../hooks/useAuthSession');
const { session } = await import('../api');

const render = (role) =>
  renderToStaticMarkup(
    <StaticRouter location={`/${role}`}>
      <AccountShell role={role}><p>secret page</p></AccountShell>
    </StaticRouter>
  );

describe('AccountShell, signed out', () => {
  it('the admin gate offers the admin key and Google, and hides the page', () => {
    const html = render('admin');
    expect(html).toContain('Admin Dashboard');
    expect(html).toContain('Admin API Key');
    expect(html).toContain('Continue with Google');
    expect(html).toContain('/clinic'); // pointer for clinics
    expect(html).not.toContain('secret page');
  });

  it('the clinic gate is Google only', () => {
    const html = render('clinic');
    expect(html).toContain('Clinic Dashboard');
    expect(html).toContain('Continue with Google');
    expect(html).not.toContain('Admin API Key');
    expect(html).not.toContain('secret page');
  });
});

describe('AccountShell, changing pages while signed in', () => {
  it('shows the page at once, without checking the account again', () => {
    session.setToken('token');
    rememberAccount({ role: 'admin' });
    const html = render('admin');
    expect(html).toContain('secret page');
    expect(html).not.toContain('Checking your account');
    session.clear();
    rememberAccount(null);
  });
});
