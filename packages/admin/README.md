## CelluLite Data Admin

A separately deployable Next.js administration application. It lives beside the customer app and API in the monorepo:

- `packages/frontend` — customer-facing application
- `packages/admin` — private administration dashboard
- `packages/backend` — shared API

## Local development

From the repository root:

```bash
yarn install
yarn workspace @cellulite/admin dev
```

The admin app runs on the Next.js default port (3000). If the customer frontend is already using that port, run:

```bash
yarn workspace @cellulite/admin dev -p 3001
```

Copy `.env.example` to `.env.local` and set `BACKEND_URL` to the backend origin. The app calls the API through its same-origin `/backend/*` rewrite so session cookies remain first-party to this app.

## Deployment

Create a separate Vercel project for this same repository and set its **Root Directory** to `packages/admin`. Set:

- `BACKEND_URL` — HTTPS origin of the CelluLite Data backend (server-side only; e.g. `https://cellulite-data-api-843a.onrender.com`).
- `ADMIN_URL` in the backend deployment — exact HTTPS origin of this admin deployment, e.g. `https://admin.example.com`.

The backend CORS allowlist now accepts the customer `FRONTEND_URL` and the separate `ADMIN_URL`. Keep the customer URL first in `FRONTEND_URL`; password recovery uses that value to construct customer reset links.

## Access and security

- Sign-in uses the existing backend `POST /api/auth/login` endpoint.
- The app immediately verifies the session using `GET /api/auth/me` and refuses access unless the returned roles include `Admin`.
- All management data and actions use the existing authenticated `/api/admin/*` endpoints or existing admin-protected bundle creation route.
- The backend remains the authority for role checks. Hiding UI is not treated as authorization.
- Admin sessions use an HttpOnly, Secure-in-production, SameSite=Lax cookie. Browser requests go through the app's same-origin `/backend/*` rewrite; the JWT is not persisted in browser storage or sent in an Authorization header.
- The backend must have the exact customer `FRONTEND_URL` and admin `ADMIN_URL` origins configured. Cookie-authenticated writes are rejected when their Origin/Referer is not allowlisted.
- Do not create an admin account from this interface. Grant the Admin role through a controlled, trusted administrative process. Never add default credentials or expose provider secrets to the browser.

## Current modules

- `/` — Overview metrics and order-health summary
- `/orders` — Order search, status filtering, reconciliation and paid-order fulfillment
- `/customers` — Customer search and individual order history
- `/reports` — Date-filtered financial reporting and CSV export
- `/bundles` — Bundle catalogue, activation and provider mapping
- `/providers` — Data Mines and Techlink wallet/connectivity checks

Each screen has its own Next.js route file under `app/`; the shared authenticated shell and navigation live in `app/components/admin-app.tsx`. Browser back/forward navigation and direct links are supported.

A dedicated GitHub Actions workflow builds this application when files under `packages/admin` change.

Provider fulfillment must remain manually controlled until credentials, bundle mapping, sandbox behaviour and callbacks have been verified.

## Provision the first administrator

Admin accounts are provisioned from the backend, never from the browser. In the backend hosting environment, set these temporary bootstrap variables:

- `ADMIN_BOOTSTRAP_EMAIL` — the administrator email address.
- `ADMIN_BOOTSTRAP_PASSWORD` — a unique password of 16–128 characters.

Run the provisioning command once from the backend workspace:

```bash
npm run admin:provision
```

Or from the monorepo root with the package manager workspace command:

```bash
yarn workspace @xbundle/backend admin:provision
```

The command creates the administrator if the email is new. If it already exists, it updates the password hash, adds the Admin role, and increments the token version to revoke existing sessions. It never writes the plaintext password to the repository or logs it. After provisioning, remove the temporary bootstrap password from the hosting environment. Keep the account password private and change it if it has been shared in an insecure channel.
