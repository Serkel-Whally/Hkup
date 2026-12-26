# CelluLite Data

CelluLite Data is a Ghana-focused mobile data bundle platform. Customers can explore available bundles across supported networks, place orders for themselves or another recipient, pay through the checkout flow, and track their order history.

> **Product name:** CelluLite Data  
> **Repository:** `Serkel-Whally/Hkup` (the existing GitHub repository slug; it is not the product name)  
> **Active development branch:** `Hkup`

## Product surfaces

- **Customer website** — Next.js application in `packages/frontend`.
- **Backend API** — Express and MongoDB in `packages/backend`.
- **Administration frontend** — separate deployment and codebase; it must not be added to the customer frontend.
- **Data providers** — server-side adapters for Data Mines and Techlink. Provider credentials must never be exposed to browser code.

## Core customer journey

1. Browse currently available data bundles.
2. Choose the network and bundle.
3. Enter and confirm the recipient number.
4. Create an order using the server-side bundle price and an idempotency key.
5. Complete payment through the hosted payment flow.
6. Verify payment on the backend.
7. Submit the paid order to its mapped provider when fulfillment has been configured.
8. Track the order status and retain the order reference.

Payment status and delivery status are separate. A paid order is not marked completed until a provider confirms delivery.

## Repository structure

```text
packages/
  frontend/       Customer-facing Next.js application
  backend/        Express API, MongoDB models, payment and provider services
.github/
  workflows/      Backend test workflow
plan.md           Product and architecture plan
packages/backend/PROVIDERS.md
                  Provider setup and operational safety notes
```

## Local development

Requirements: Node.js 20 or later, Yarn, and a MongoDB instance.

Install dependencies from the repository root:

```bash
yarn install
```

Run the customer frontend and backend together:

```bash
yarn dev
```

Build the workspace:

```bash
yarn build
```

Run backend tests:

```bash
yarn workspace @xbundle/backend test
```

The workspace package identifiers currently retain the legacy `@xbundle/*` names for compatibility with existing scripts. These are internal package identifiers, not customer-facing branding.

## Backend configuration

Configure secrets in the backend deployment environment. Never commit real credentials.

Core settings include:

- `MONGODB_URI`
- `JWT_SECRET` (strong random secret, at least 32 characters)
- `FRONTEND_URL` (allowed customer frontend origin and payment callback base)
- `BACKEND_URL` (public HTTPS backend base URL for provider callbacks)
- `PAYSTACK_SECRET_KEY`
- `DATAMINES_API_KEY`
- `DATAMINES_WEBHOOK_SECRET`
- `TECHLINK_API_KEY`
- `AUTO_FULFILL_PAID_ORDERS` (keep disabled until provider sandbox tests and bundle mappings are verified)

See [provider configuration and delivery safety](packages/backend/PROVIDERS.md) before enabling live fulfillment.

## Operational safety

- Provider API keys stay on the backend.
- Only backend-verified payments can trigger fulfillment.
- Each bundle must have an explicit provider product mapping.
- Ambiguous provider submissions are not automatically retried or sent to another provider.
- Never mark an order completed without a trusted provider delivery confirmation.
- Provider failure and customer refund are separate processes; refunds require an auditable workflow.
- Keep the administration frontend separate from the customer application.

## Current implementation status

Security improvements, hosted Paystack checkout, order idempotency, protected administration APIs, provider adapters, provider mapping controls, and provider callback/reconciliation foundations have been added.

Live delivery is not yet verified. It still depends on real provider accounts, valid credentials, provider wallet funding, accurate bundle mappings, sandbox tests, and production configuration. Do not enable automatic live fulfillment until those steps have passed.

Automated tests and deployment checks must be confirmed from their actual CI results; a pushed commit alone is not proof of a successful build or deployment..

