import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.stubEnv('VITE_API_URL', 'https://api.test/');

const { api, request, session, ApiError, isUnauthorized, isForbidden, isRateLimitError } = await import('./index');

const respond = (status, body) =>
  Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    text: () => Promise.resolve(body === undefined ? '' : JSON.stringify(body)),
  });

let fetchMock;
beforeEach(() => {
  session.clear();
  fetchMock = vi.fn(() => respond(200, { ok: true }));
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

const lastCall = () => {
  const [url, init] = fetchMock.mock.calls.at(-1);
  return { url, init, body: typeof init.body === 'string' ? JSON.parse(init.body) : undefined };
};
const BASE = 'https://api.test/api/v1';

describe('request()', () => {
  it('sends a GET as a simple request: no body, no Content-Type, no token', async () => {
    session.setToken('tok');
    await request('GET', '/places/nearby', { query: { lat: 1, blank: '', nothing: null } });
    const { url, init } = lastCall();
    expect(url).toBe(`${BASE}/places/nearby?lat=1`);
    expect(init.body).toBeUndefined();
    expect(init.headers['Content-Type']).toBeUndefined();
    expect(init.headers.Authorization).toBeUndefined(); // only sent when asked (auth: true)
  });

  it('sends the session token only when auth is requested', async () => {
    session.setToken('tok');
    await request('GET', '/admin/places', { auth: true });
    expect(lastCall().init.headers.Authorization).toBe('Bearer tok');
  });

  it('throws an ApiError with the API code and status', async () => {
    fetchMock.mockImplementationOnce(() => respond(429, { code: 'P0429', message: 'Too many requests.' }));
    const error = await request('POST', '/bookings', { body: {} }).catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ code: 'P0429', status: 429, message: 'Too many requests.' });
    expect(isRateLimitError(error)).toBe(true);
  });

  it("files Laravel's code-less 422 under the bad-input code", async () => {
    fetchMock.mockImplementationOnce(() => respond(422, { message: 'The email field is required.', errors: {} }));
    await expect(request('POST', '/bookings', { body: {} })).rejects.toMatchObject({
      code: '22023',
      message: 'The email field is required.',
    });
  });
});

describe('public endpoints', () => {
  it('places.nearby sends snake_case query args', async () => {
    await api.places.nearby({ lat: 29.7, lng: -95.4, radiusKm: 25, limit: 20, offset: undefined });
    expect(lastCall().url).toBe(`${BASE}/places/nearby?lat=29.7&lng=-95.4&radius_km=25&limit=20`);
  });

  it('places.search sends the location', async () => {
    await api.places.search({ location: 'Houston, TX', limit: 20, offset: 40 });
    expect(lastCall().url).toBe(`${BASE}/places/search?location=Houston%2C+TX&limit=20&offset=40`);
  });

  it('places.get encodes the id and resolves to null on a 404', async () => {
    await api.places.get('ChIJ/a b');
    expect(lastCall().url).toBe(`${BASE}/places/ChIJ%2Fa%20b`);
    fetchMock.mockImplementationOnce(() => respond(404, { code: 'P0002', message: 'Clinic not found' }));
    await expect(api.places.get('gone')).resolves.toBeNull();
    fetchMock.mockImplementationOnce(() => respond(500, { message: 'boom' }));
    await expect(api.places.get('x')).rejects.toMatchObject({ status: 500 });
  });

  it('places.redirectUrl puts the id in the path and leaves out blanks', () => {
    const url = api.places.redirectUrl('p1', {
      type: 'website',
      referralId: 'REF-1',
      sessionId: 's',
      screeningId: null,
      searchLocation: '',
    });
    expect(url).toBe(`${BASE}/places/p1/redirect?type=website&referral_id=REF-1&session_id=s`);
  });

  it('referrals.track sends a snake_case body and passes keepalive', async () => {
    await api.referrals.track(
      { interactionType: 'PHONE_CLICKED', placeId: 'p1', referralId: null, metadata: { a: 1 } },
      { keepalive: true }
    );
    const { init, body } = lastCall();
    expect(init.keepalive).toBe(true);
    expect(body).toEqual({ interaction_type: 'PHONE_CLICKED', place_id: 'p1', metadata: { a: 1 } });
  });

  it('bookings.submit sends the form in snake_case, honeypot left out when empty', async () => {
    await api.bookings.submit({
      placeId: 'p1',
      fullName: 'A B',
      phone: '1',
      email: 'a@b.c',
      preferredTimes: ['2026-11-12T14:30'],
      preferredTimesTo: ['2026-11-12T16:00'],
      company: '',
    });
    expect(lastCall().url).toBe(`${BASE}/bookings`);
    expect(lastCall().body).toEqual({
      place_id: 'p1',
      full_name: 'A B',
      phone: '1',
      email: 'a@b.c',
      preferred_times: ['2026-11-12T14:30'],
      preferred_times_to: ['2026-11-12T16:00'],
    });
  });

  it('location.detect passes the abort signal', async () => {
    const controller = new AbortController();
    await api.location.detect({ signal: controller.signal });
    expect(lastCall().url).toBe(`${BASE}/location/detect`);
    expect(lastCall().init.signal).toBe(controller.signal);
  });
});

describe('admin endpoints', () => {
  beforeEach(() => session.setToken('tok'));

  it('send the token', async () => {
    await api.admin.places.list({ search: 'derm', limit: 20, offset: 0, missing: null });
    const { url, init } = lastCall();
    expect(url).toBe(`${BASE}/admin/places?search=derm&limit=20&offset=0`);
    expect(init.headers.Authorization).toBe('Bearer tok');
  });

  it('places.update sends the patch as given, nulls kept', async () => {
    await api.admin.places.update('p1', { website: null, phone: '555' });
    const { init, body } = lastCall();
    expect(init.method).toBe('PATCH');
    expect(body).toEqual({ website: null, phone: '555' });
  });

  it('places.setDisabled keeps false and setHours keeps an empty list', async () => {
    await api.admin.places.setDisabled('p1', false);
    expect(lastCall().body).toEqual({ disabled: false });
    await api.admin.places.setHours('p1', []);
    expect(lastCall().body).toEqual({ periods: [] });
    expect(lastCall().init.method).toBe('PUT');
  });

  it('places.unlinkDermatologist is a DELETE with a snake_case body', async () => {
    await api.admin.places.unlinkDermatologist('p1', { npi: null, linkId: 7 });
    const { url, init, body } = lastCall();
    expect(url).toBe(`${BASE}/admin/places/p1/dermatologists`);
    expect(init.method).toBe('DELETE');
    expect(body).toEqual({ link_id: 7 });
  });

  it('places.setDisplay PATCHes only the sent switches, false kept', async () => {
    await api.admin.places.setDisplay('p/1', { phone: false });
    const { url, init, body } = lastCall();
    expect(url).toBe(`${BASE}/admin/places/p%2F1/display`);
    expect(init.method).toBe('PATCH');
    expect(init.headers.Authorization).toBe('Bearer tok');
    expect(body).toEqual({ phone: false });
    await api.admin.places.setDisplay('p1', { doctors: 'both' });
    expect(lastCall().body).toEqual({ doctors: 'both' });
  });

  it('places.setPriority / clearPriority', async () => {
    await api.admin.places.setPriority({ addressId: 3, priorityRank: 1 });
    expect(lastCall().body).toEqual({ address_id: 3, priority_rank: 1 });
    await api.admin.places.clearPriority(3);
    expect(lastCall().init.method).toBe('DELETE');
    expect(lastCall().body).toEqual({ address_id: 3 });
  });

  it('referral filters become snake_case query args', async () => {
    await api.admin.referrals.summary({ clinicId: 'p1', interactionType: 'PHONE_CLICKED', dateFrom: '2026-01-01', limit: 5 });
    expect(lastCall().url).toBe(
      `${BASE}/admin/referrals/summary?clinic_id=p1&interaction_type=PHONE_CLICKED&date_from=2026-01-01&limit=5`
    );
  });

  it('bookings.list / setStatus / remove', async () => {
    await api.admin.bookings.list({ status: 'new', placeId: 'p1', sort: 'newest', limit: 50, offset: 0 });
    expect(lastCall().url).toBe(`${BASE}/admin/bookings?status=new&place_id=p1&sort=newest&limit=50&offset=0`);
    await api.admin.bookings.setStatus('12', 'booked');
    expect(lastCall().url).toBe(`${BASE}/admin/bookings/12`);
    expect(lastCall().body).toEqual({ status: 'booked' });
    await api.admin.bookings.remove('12');
    expect(lastCall().init.method).toBe('DELETE');
  });
});

describe('account and clinic endpoints', () => {
  beforeEach(() => session.setToken('tok'));

  it('accounts.invite sends snake_case and drops blanks; update keeps only what changed', async () => {
    await api.admin.accounts.invite({ name: 'Dr. Lee', email: 'lee@x.com', role: 'clinic', placeIds: ['p1'] });
    expect(lastCall().url).toBe(`${BASE}/admin/accounts`);
    expect(lastCall().body).toEqual({ name: 'Dr. Lee', email: 'lee@x.com', role: 'clinic', place_ids: ['p1'] });

    await api.admin.accounts.update('a1', { status: 'suspended' });
    expect(lastCall().url).toBe(`${BASE}/admin/accounts/a1`);
    expect(lastCall().init.method).toBe('PATCH');
    expect(lastCall().body).toEqual({ status: 'suspended' });
  });

  it('clinic edits go to /clinic/places with the same bodies as the admin ones', async () => {
    await api.clinic.update('p1', { phone: '555' });
    expect(lastCall().url).toBe(`${BASE}/clinic/places/p1`);
    expect(lastCall().body).toEqual({ phone: '555' });
    await api.clinic.setHours('p1', []);
    expect(lastCall().body).toEqual({ periods: [] });
    await api.clinic.unlinkDermatologist('p1', { npi: '123' });
    expect(lastCall().init.method).toBe('DELETE');
    expect(lastCall().body).toEqual({ npi: '123' });
  });

  it('clinic.setDisplay PATCHes the clinic display route, false kept', async () => {
    await api.clinic.setDisplay('p1', { hours: false });
    const { url, init, body } = lastCall();
    expect(url).toBe(`${BASE}/clinic/places/p1/display`);
    expect(init.method).toBe('PATCH');
    expect(body).toEqual({ hours: false });
  });

  it('clinic reads send snake_case filters and the token', async () => {
    await api.clinic.bookings({ status: 'new', placeId: 'p1', limit: 50 });
    expect(lastCall().url).toBe(`${BASE}/clinic/bookings?status=new&place_id=p1&limit=50`);
    expect(lastCall().init.headers.Authorization).toBe('Bearer tok');
    await api.clinic.referralSummary({ clinicId: 'p1', dateFrom: '2026-12-01' });
    expect(lastCall().url).toBe(`${BASE}/clinic/referrals/summary?clinic_id=p1&date_from=2026-12-01`);
  });

  it('a photo upload is multipart: a FormData body and no JSON Content-Type', async () => {
    const file = new File(['x'], 'front.jpg', { type: 'image/jpeg' });
    await api.clinic.media.upload('p1', file);
    const { url, init } = lastCall();
    expect(url).toBe(`${BASE}/clinic/places/p1/media`);
    expect(init.method).toBe('POST');
    expect(init.body).toBeInstanceOf(FormData);
    expect(init.body.get('file')).toBeInstanceOf(File);
    expect(init.headers['Content-Type']).toBeUndefined();
    await api.clinic.media.remove('m1');
    expect(lastCall().url).toBe(`${BASE}/clinic/media/m1`);
  });

  it('a 403 from a Google sign-in keeps its code', async () => {
    fetchMock.mockImplementationOnce(() => respond(403, { code: 'account_suspended', message: 'Suspended.' }));
    const error = await api.auth.me().catch((e) => e);
    expect(isForbidden(error)).toBe(true);
    expect(error.code).toBe('account_suspended');
    expect(session.getToken()).toBe('tok'); // only a 401 ends the session
  });
});

describe('session', () => {
  it('login keeps the token and later admin calls send it', async () => {
    fetchMock.mockImplementationOnce(() => respond(200, { token: 'abc', expires_at: 'x', account: {} }));
    await api.auth.login('the-key');
    expect(lastCall().body).toEqual({ admin_key: 'the-key' });
    expect(session.getToken()).toBe('abc');

    await api.admin.places.list();
    expect(lastCall().init.headers.Authorization).toBe('Bearer abc');
  });

  it('a wrong key is a 401 that does not sign anyone out', async () => {
    const listener = vi.fn();
    const off = session.onExpire(listener);
    fetchMock.mockImplementationOnce(() => respond(401, { code: '28000', message: 'bad key' }));
    const error = await api.auth.login('nope').catch((e) => e);
    expect(isUnauthorized(error)).toBe(true);
    expect(listener).not.toHaveBeenCalled();
    off();
  });

  it('a 401 on an admin call expires the session and tells listeners', async () => {
    const listener = vi.fn();
    const off = session.onExpire(listener);
    session.setToken('old');
    fetchMock.mockImplementationOnce(() => respond(401, { code: 'token_invalid', message: 'expired' }));
    await expect(api.admin.places.list()).rejects.toMatchObject({ status: 401 });
    expect(session.hasToken()).toBe(false);
    expect(listener).toHaveBeenCalledTimes(1);
    off();
  });

  it('a late 401 for a token that was already replaced does not end the new session', async () => {
    session.setToken('old');
    let answer;
    fetchMock.mockImplementationOnce(() => new Promise((resolve) => (answer = resolve)));
    const pending = api.admin.places.list().catch((e) => e);
    session.setToken('new'); // signed out and in again while the call was in flight
    answer(await respond(401, { code: 'token_invalid', message: 'expired' }));
    await pending;
    expect(session.getToken()).toBe('new');
  });

  it('logout forgets the token at once and tells the server with the old one', async () => {
    session.setToken('abc');
    const done = api.auth.logout();
    expect(session.hasToken()).toBe(false); // before the request finishes
    await done;
    const { url, init } = lastCall();
    expect(url).toBe(`${BASE}/auth/logout`);
    expect(init.headers.Authorization).toBe('Bearer abc');
  });

  it('logout with no session makes no request and never throws', async () => {
    await api.auth.logout();
    expect(fetchMock).not.toHaveBeenCalled();
    session.setToken('abc');
    fetchMock.mockImplementationOnce(() => Promise.reject(new TypeError('offline')));
    await expect(api.auth.logout()).resolves.toBeUndefined();
  });
});
