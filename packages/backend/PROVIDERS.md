# Hkup data-provider integration

Hkup keeps provider credentials on the backend. Never put either API key in frontend environment variables or browser code.

## Environment variables

Set these in the backend deployment environment:

- `DATAMINES_API_KEY` — Data Mines reseller API key.
- `DATAMINES_WEBHOOK_SECRET` — signing secret from Data Mines Dashboard → API.
- `DATAMINES_BASE_URL` — optional; defaults to `https://www.dataminesgh.com/api/reseller/v1`.
- `TECHLINK_API_KEY` — Techlink API key. Use a `tlg_test_` key while testing.
- `TECHLINK_BASE_URL` — optional; defaults to `https://api.techlinkgh.com/api/v1`.
- `BACKEND_URL` — public HTTPS base URL of the backend, required for Techlink order callbacks.
- `AUTO_FULFILL_PAID_ORDERS` — set to `true` only after both provider credentials and bundle mappings have been tested; verified Paystack payments will then trigger server-side fulfillment automatically. It is disabled by default.

## Bundle mapping

Each bundle must be mapped to the selected provider before it can be dispatched:

- Data Mines: `provider=DATAMINES` and a `dataMinesProductId` copied from the live `/products.php` response.
- Techlink: `provider=TECHLINK` and a `techlinkProductName` that exactly matches the provider catalogue.

An administrator can set a mapping through the protected backend endpoint:

`PATCH /api/admin/bundles/:bundleId/provider`

Data Mines request body:
`{ "provider": "DATAMINES", "dataMinesProductId": 123 }`

Techlink request body:
`{ "provider": "TECHLINK", "techlinkProductName": "MTN 2GB" }`

The customer-facing frontend remains separate from the administration frontend.

## Operations endpoints

All endpoints below require an authenticated administrator:

- `GET /api/admin/providers/status` — reports which credentials are configured, without returning secrets.
- `GET /api/admin/providers/balances` — checks both provider wallets.
- `GET /api/admin/providers/datamines/products` — retrieves the current Data Mines catalogue for mapping product IDs.
- `POST /api/admin/orders/:orderId/fulfill` — submits an already-paid order to the provider mapped to its bundle.
- `POST /api/admin/orders/:orderId/reconcile` — refreshes a Data Mines order status by provider reference or Hkup client reference.

## Delivery safety

- Never dispatch an order before Hkup confirms its payment as PAID.
- Data Mines receives Hkup's unique order ID as `client_ref`, so a repeated submission uses the same upstream idempotency reference.
- Data Mines webhook events are accepted only after HMAC-SHA256 verification using the raw request body. Configure the callback URL as `https://YOUR_BACKEND/api/payments/datamines/webhook`.
- Techlink receives a unique per-order callback URL containing a cryptographically random token; Hkup stores only its SHA-256 hash and uses it to authenticate callback requests. Configure `BACKEND_URL` so these callback URLs resolve publicly.
- Techlink test keys simulate orders; they do not deliver to real mobile numbers and do not debit the provider wallet.
- Techlink's public API summary documents asynchronous callbacks and an on-demand verify action but does not publish a signed callback scheme or the exact verify request schema. Hkup protects its callback endpoint with a unique, unguessable per-order URL token. Any callback must still match the order's provider token and a recognized status before the order can become completed. Ambiguous submissions are never automatically retried; reconcile those with Techlink before taking further action.
- If a provider request times out or returns an unclear response, Hkup records fulfillment as UNKNOWN and does not automatically submit to the other provider. This prevents accidental duplicate data delivery.
- A provider failure is not the same as a customer refund. Customer refunds must be handled through a separately audited refund workflow.

## Current integration boundary

Provider adapters, bundle mapping, administrator dispatch, provider balance checks, signed Data Mines webhooks, and token-protected Techlink callbacks are implemented. Live operation still requires the account credentials, correct bundle mappings, provider wallet funding, and sandbox testing. Do not enable live fulfillment until those checks are complete.
