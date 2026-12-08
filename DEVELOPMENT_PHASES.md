# CelluLite Data — Development Phases Roadmap

Last audited and updated: 2026-12-08  
Source of truth: `plan.md`  
Current state: **MVP implementation in progress; production launch blocked by integration verification and hardening.**

This roadmap records implementation evidence separately from live-provider verification. A checked item means code or a build/test exists; it does not mean the live workflow has been proven.

## Product architecture

- [x] Customer application in `packages/frontend`
- [x] Separate administration application in `packages/admin`
- [x] Express/MongoDB API in `packages/backend`
- [x] Keep admin source out of the customer frontend
- [x] Ghana-focused MTN, Telecel and AirtelTigo bundle catalogue

## Phase 1 — Foundation

### Implemented
- [x] Monorepo and Next.js/Express application structure
- [x] MongoDB/Mongoose data models
- [x] Customer registration, login, logout and password reset flow
- [x] JWT validation and token-version invalidation
- [x] Admin authentication, provisioning and role checks
- [x] Finance permission guards and delegated staff permissions
- [x] Customer-owned order, wallet and support-ticket access checks
- [x] CORS allowlist configuration
- [x] API security response headers
- [x] In-process rate limits on login, registration, password recovery, reset and payment initialization/verification

### Remaining
- [ ] Move rate-limit counters to a shared store before running multiple backend instances
- [x] Add HttpOnly session-cookie issuance and validation in the backend
- [x] Add origin validation for state-changing requests authenticated by the session cookie
- [x] Route customer and admin browser API traffic through same-origin Next.js `/backend/*` rewrites
- [x] Stop persisting customer/admin bearer tokens in browser local storage and stop sending bearer headers from the updated clients
- [ ] Remove the temporary JWT field from login/register JSON responses after both deployed clients are confirmed updated
- [ ] Verify cookie persistence, refresh, logout, expiry and customer/admin isolation in real browsers and deployed environments
- [ ] Complete the CSRF/XSS review; the current origin check is a defense-in-depth control, not a full security audit
- [ ] Formal CSRF/XSS review for the customer and admin web applications
- [ ] Configure and test GitHub branch protection and required checks

## Phase 2 — Customer application

### Implemented
- [x] Landing, login and signup pages
- [x] Dashboard and bundle browsing
- [x] Checkout and recipient phone validation
- [x] Transaction list and transaction details
- [x] Wallet balance, funding and ledger views
- [x] Profile overview and Settings → Account editing
- [x] Support centre and authenticated customer tickets
- [x] In-app notifications
- [x] Privacy and terms pages
- [x] Public bundle browsing with authenticated purchase flow

### Remaining
- [ ] Finish all account preference actions
- [ ] Add customer receipt generation and download/share
- [ ] Complete notification preferences and delivery channels
- [ ] Add optional support attachments
- [ ] Perform automated and manual route/link click-through tests
- [ ] Test desktop and tablet layouts without regressing the approved mobile layouts

## Phase 3 — Backend commerce and finance

### Implemented in code
- [x] Bundle catalogue model and active-bundle listing
- [x] Order creation, customer ownership and idempotency
- [x] Separate order, payment and fulfillment states
- [x] Paystack initialization, verification and signed webhook handling
- [x] Structured payment records
- [x] Wallet funding and integer-pesewa balance ledger
- [x] Atomic wallet-funded purchases
- [x] Refund request, approval and reconciliation foundations
- [x] Dual-control audited wallet adjustments
- [x] Financial reconciliation and persisted security alerts
- [x] Data Mines and Techlink adapter/callback foundations
- [x] In-app order/payment notifications

### Not yet production-verified
- [ ] Paystack live/test-mode end-to-end funding and order payment with deployed webhook
- [ ] Data Mines and Techlink delivery with valid credentials, real product mappings and provider balances
- [ ] Provider success, failure, timeout and unknown-outcome recovery tests
- [ ] MongoDB transaction execution against the deployed Atlas topology
- [ ] Paystack refund settlement and signed refund status events
- [ ] Legacy payment-record backfill and full provider settlement reconciliation

## Phase 4 — Administration application

### Implemented
- [x] Separate admin application and authentication
- [x] Overview dashboard
- [x] Order and customer management
- [x] Bundle catalogue and provider mapping
- [x] Provider monitoring foundations
- [x] Payment history (read-only)
- [x] Wallet inspection and ledger history
- [x] Refund request/approval workflow
- [x] Dual-control wallet adjustments
- [x] Staff permissions
- [x] Finance reconciliation and security alerts
- [x] Support ticket inbox and replies
- [x] Audit-history foundations and reports

### Remaining
- [ ] Dedicated network management screen and API
- [ ] Secure provider configuration interface (secrets must remain server-side)
- [ ] Admin announcements and broadcast management
- [ ] Dedicated system settings
- [ ] Improve order timeline and pricing controls
- [ ] Expand audit coverage to all sensitive admin and system mutations
- [ ] Verify admin provisioning and sign-in in the deployed environment

## Phase 5 — Operational features

- [ ] Generate printable/downloadable/shareable receipts
- [ ] Email notifications for important account, payment and order events
- [ ] Push notifications
- [ ] Optional SMS/WhatsApp notifications after provider selection and cost review
- [ ] Admin announcements and customer broadcasts
- [ ] Expense and provider-cost reporting
- [ ] Scheduled financial reconciliation and security scans
- [ ] Provider settlement reconciliation
- [ ] Broader immutable system audit events

## Phase 6 — Security, quality and production readiness

### Implemented foundations
- [x] JWT verification on protected backend routes
- [x] CORS origin allowlist
- [x] Defensive API security headers (CSP, frame, MIME, referrer and permissions policies)
- [x] Sensitive-endpoint rate limiting
- [x] Input validation on key authentication, checkout, support and finance operations
- [x] Automated backend test workflow
- [x] Frontend and admin build workflows

### Important limitations
- The current rate limiter is **in-memory and per process**. It is a first protective layer, not a distributed production limiter. Configure a shared store before scaling to multiple instances.
- The API CSP is intentionally restrictive for JSON API responses; it is not a substitute for a separately reviewed frontend CSP.
- A successful build does not prove route authorization, visual responsiveness, payment settlement or provider delivery.
- Backend tests passed on security commit `e8e74e7cb8f2d8d79374884b1e0ac50c8e8a859e` (GitHub Actions run `48150968961`). The cookie-session backend suite passed on commit `c2ee41c5ddbf8858c73c9fe7f6937320794e99e4` (55 tests, 0 failures; run `48153559751`). The customer and admin build workflows are running against the proxy configuration update and must be confirmed before treating the current branch head as build-verified.
- Customer and admin clients now use same-origin `/backend/*` rewrites and HttpOnly cookies. Login/register responses still include a temporary legacy JWT for compatibility with older deployed clients; remove that field only after both Vercel deployments are confirmed updated.
- Cookie behavior and CSRF origin checks have not yet been verified against the live Render/Vercel deployments.
- The Render service is configured to auto-deploy only when checks pass. The Vercel GitHub checks on the current branch head reported `build-rate-limit`, while the repository's customer/admin build workflows and backend tests passed. The Render deployment therefore remains on the previous backend commit until the deployment gate is cleared; do not claim the cookie migration is live.

### Remaining before production
- [ ] Shared-store rate limiting and endpoint-wide abuse controls
- [x] Implement HttpOnly cookie sessions and remove browser token persistence from updated clients
- [ ] Remove legacy JWT response fields after deployment compatibility window
- [ ] Verify cookie/CSRF behavior in deployed browsers and complete CSRF/XSS security review
- [ ] Frontend CSP and security-header review
- [ ] Full API route authorization matrix tests
- [ ] Payment and refund edge-case integration tests
- [ ] Provider failure/recovery integration tests
- [ ] Accessibility audit (WCAG 2.1 AA)
- [ ] Responsive testing across supported screen sizes
- [ ] Performance and load testing
- [ ] Production monitoring and alerting
- [ ] Verify MongoDB backups and restore procedure
- [ ] Confirm privacy policy and terms against actual data practices
- [ ] Verify all deployment environment variables and production URLs

## Release gate

CelluLite Data must not be described as production-ready until all of the following are demonstrated:

1. A customer can register, sign in and securely access only their own records.
2. A customer can purchase a bundle using wallet and Paystack without duplicate charges.
3. The backend verifies payment independently of the browser redirect.
4. A paid order is submitted once to the correct provider and reaches a verified final state.
5. Failed/uncertain fulfillment is reconciled safely and refunded when appropriate.
6. Wallet balance, payment records, ledger and provider settlement reconcile.
7. Admin actions are role/permission checked and audited.
8. Automated tests pass on the release commit and the deployed services are healthy.
9. Security, backup, accessibility and responsive checks are completed.

## Current delivery notes

- Project code is maintained in the `Hkup` repository/branch while the product name is **CelluLite Data**.
- Customer frontend and admin frontend are separately deployed.
- Render backend and MongoDB Atlas configuration exist; live operational workflows still require verification.
- Paystack remains in test mode according to the latest supplied setup information.
- Data Mines, Techlink and Resend credentials/configuration were not confirmed as ready.
- Vercel deployment rate limiting is currently blocking Vercel's own checks (`build-rate-limit`) even though GitHub Actions frontend/admin builds pass. The backend was deployed manually after its tests passed; the frontend/admin Vercel deployments remain blocked.
