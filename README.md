# skinvue-booking

Dermatologist referral and clinic booking app. Visitors search for clinics, view details and hours, and send an appointment request. Staff review requests and edit clinic details in the admin pages.

This app was split out of the skinvue AI skin-screening app and has no connection to it. It is a static React single-page app with no server of its own. All data comes from the booking API (a Laravel app, `booking-api`, deployed on Render).

## Pages

| Route | Page |
|---|---|
| `/` | Dermatologist referral (home): search, clinic details, request an appointment |
| `/contact` | Contact form |
| `/admin` | Admin dashboard |
| `/admin/requests` | Appointment requests |
| `/admin/clinics` | Clinic and hours editor, referral analytics |
| `/admin/accounts` | Invite, activate and suspend admins and partnered clinics |
| `/clinic` | Clinic dashboard (Google sign-in): details, photos, requests and activity for the clinic's own places |

`/dermatologist-referral` redirects to `/`. Unknown URLs redirect to `/`.

## Stack

- React 18, React Router 6, Vite 5
- Plain CSS per component, with shared tokens in `src/components/css/theme.css`
- Vitest for unit tests
- The booking API (Laravel), called over REST

## Getting started

Requires Node.js 18 or later.

```bash
npm install
cp .env.example .env   # then set VITE_API_URL
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Run the unit tests (`clinicHours`, `hoursEditor`) |

## Environment variables

| Variable | Description |
|---|---|
| `VITE_API_URL` | Base URL of the booking API, no trailing slash (e.g. `https://wss-booking-api.onrender.com`), or `/` to use the proxy (below) |
| `API_PROXY_TARGET` | Where the dev server forwards `/api` in proxy mode. Defaults to `http://localhost:8000` |

Nothing secret belongs in this app. `.env` is git-ignored. With a full `VITE_API_URL` the browser calls the API directly, so the API must list this site's origin (and `http://localhost:5173` for development) in its CORS allowed origins.

### Proxy mode

Set `VITE_API_URL=/` and the app calls its own `/api/v1/...` instead. `npm run dev` and `npm run preview` forward `/api` to `API_PROXY_TARGET`, and on Vercel the first rewrite in `vercel.json` forwards it to the Render API. The browser only ever talks to one origin, so no CORS setup is needed. The Vercel destination is fixed in `vercel.json`; change it there if the API moves.

## How it talks to the API

Pages and components only render. Hooks in `src/hooks/` hold the state (loading, paging, errors) and call `src/api/`, which does the fetching: one file per resource (`places`, `bookings`, `referrals`, `auth`, `admin/*`), re-exported as `api` from `src/api/index.js`. Options are camelCase at the call site and become snake_case on the wire. The API wraps the Postgres functions that live in the separate `wss-clinic-referrals` repo; the endpoints are in `booking-api/routes/api.php`.

- **Public:** nearby and search (`useClinicSearch`), clinic details (`useClinic`), the booking form (`useSubmitBooking`), plus the tracked redirect and IP location, which `utils/referralTracking.js` and `lib/ipLocation.js` call directly.
- **Admin:** `api.admin.*` sends the session token as `Authorization: Bearer ...`. A 401 on any admin call clears the session and returns to the key gate (`session.onExpire`), so pages don't handle it.

Appointment requests are stored in the database. The Microsoft Teams notification is sent from there, so nothing for it lives in this app.

## Admin access

The admin pages are protected by a single shared admin key, not by user accounts.

1. Open any `/admin` page and enter the key.
2. The app sends it once to `POST /auth/admin-login` and gets back a bearer token. The token (not the key) is kept in `sessionStorage` for the browser session.
3. The token is sent with each admin call. When it expires or is rejected (HTTP 401), the app returns to the key gate.

**Google sign-in (admins and clinics).** When `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` are set, the admin gate also shows "Continue with Google", and `/clinic` uses it as its only sign-in. Supabase handles the login and the app sends its access token to the API as the bearer token (`useAuthSession` copies it into the API session). After sign-in the app asks `GET /auth/me` who it is: an admin opens `/admin`, a clinic opens `/clinic`, and the wrong area shows a pointer to the right one. Accounts are invite-only: an admin adds the email at `/admin/accounts`, and a suspended or uninvited Google account is refused with a message. The admin key keeps working next to it.

**Clinic dashboard (`/clinic`).** A clinic sees only the places linked to its account. It reuses the admin editors for details, hours and doctors (through `api.clinic`), manages its photos (JPG, PNG or WebP, 5 MB, 20 per clinic), and reads its booking requests and visitor activity. Hiding a clinic and the sponsored pin stay admin-only.

The key is set in the database with `select private.set_admin_key('<key>')` and must be at least 12 characters. See the `wss-clinic-referrals` repo for details.

## Project structure

```
src/
  App.jsx, main.jsx, App.css
  pages/
    DermatologistReferral.jsx   home page
    ContactPage.jsx
    AdminDashboard.jsx, AdminRequests.jsx, AdminClinics.jsx, AdminAccounts.jsx
    ClinicDashboard.jsx         /clinic
    css/
  components/
    SiteShell.jsx               header, footer and phone bottom nav
    AccountShell.jsx            sign-in card and page frame for /admin and /clinic
    clinic/                     the clinic dashboard tabs (details, photos, activity)
    ClinicDetailsModal.jsx, AppointmentRequestModal.jsx, ContactView.jsx
    Icons.jsx
    admin/                      AdminShell (key gate), the Clinics tabs, PlaceEditor
    css/                        theme.css, SiteShell.css, ContactView.css
  hooks/                        state and loading for each feature (useAuthSession, useBookingRequests, ...)
  api/                          fetch, token session and one file per resource
  lib/                          ipLocation
  utils/                        clinicHours, hoursEditor, paging, referralReport, referralTracking
```

## Known leftovers from the split

- The page title, description and `manifest.json` name still say "AI Skin Screening".
- `src/utils/referralTracking.js` still creates a screening id and sends `source: 'ai_screening_results'` to the API. The database column default also uses that value.

## Deploy (Vercel)

The app builds to static files in `dist/` (`npm run build`); Vercel detects Vite on its own.

- **Environment variables** (Project Settings, for Production, Preview and Development): `VITE_API_URL`. It is read at **build time**, so after changing it, redeploy. Never put the admin key here (that is typed in the browser).
- **`vercel.json`** sends every path that is not a real file to `index.html`, so a refresh or a shared link on `/admin`, `/contact` and the other client-side routes works.
- **Test phase only:** `vercel.json` also adds an `X-Robots-Tag: noindex, nofollow` header so the test site stays out of search engines. Remove that header before a real launch.
- Give testers the **Production** URL (from `main`). Preview deployments from other branches are behind Vercel's login by default.
- The clinic data is Texas-only, so visitors elsewhere see "We don't have clinics near … yet" until they search a Texas city or ZIP.
