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

Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_API_URL` to the backend URL.

## Deployment

Create a separate Vercel project for this same repository and set its **Root Directory** to `packages/admin`. Set:

- `NEXT_PUBLIC_API_URL` — public HTTPS URL of the CelluLite Data backend.
- `ADMIN_URL` in the backend deployment — exact HTTPS origin of this admin deployment, e.g. `https://admin.example.com`.

The backend CORS allowlist now accepts the customer `FRONTEND_URL` and the separate `ADMIN_URL`. Keep the customer URL first in `FRONTEND_URL`; password recovery uses that value to construct customer reset links.

## Access and security

- Sign-in uses the existing backend `POST /api/auth/login` endpoint.
- The app immediately verifies the session using `GET /api/auth/me` and refuses access unless the returned roles include `Admin`.
- All management data and actions use the existing authenticated `/api/admin/*` endpoints or existing admin-protected bundle creation route.
- The backend remains the authority for role checks. Hiding UI is not treated as authorization.
- Admin tokens are stored in this app's own browser local storage, separate from the customer app's storage key. This preserves the current bearer-token architecture; an HttpOnly cookie migration remains a future security improvement.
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
