# CelluLite Data — Development Phases Roadmap

This document outlines the 6-phase development plan for the CelluLite Data platform as defined in `plan.md`.

## Project Overview

**CelluLite Data** is a Ghana-focused mobile data bundle platform. The project consists of:
- **Customer Platform**: Where users browse, purchase, and manage data bundles
- **Admin Platform**: Where staff manage bundles, orders, payments, customers, and operations
- **Backend API**: Express.js + MongoDB handling all business logic, payments, and provider integration

---

## Phase 1 — Foundation 🔄 (In Progress)

**Focus**: Core infrastructure, authentication, and database setup

### Objectives
- [x] Project setup (monorepo, Next.js + Express.js)
- [x] Design system (Tailwind CSS, components)
- [x] Basic authentication (JWT, login/signup)
- [x] Database schema (MongoDB with Mongoose)
- [x] User models and profiles
- [x] Admin authentication foundation (admin-only login and provisioning)
- [x] Permission-scoped finance API guards and audited staff permission assignment (`finance:read`, refund request, approval and processing)

### Deliverables
- Working authentication system
- User registration and login
- Protected API endpoints
- JWT token management
- Basic user profile schema

### Current Status
🔄 **In Progress** — Customer authentication and protected endpoints are implemented. Admin login/provisioning and admin-only route protection exist; permission-scoped finance guards and administrator-controlled staff permission assignment now exist; final production configuration remains incomplete.

---

## Phase 2 — Customer UI 🔄 (In Progress)

**Focus**: Building all customer-facing pages and flows

### Objectives
- [x] Landing page
- [x] Dashboard (shell structure in place)
- [x] Buy Data page (network and bundle selection)
- [x] Checkout form (recipient number, payment methods)
- [x] Profile page (basic structure)
- [x] Transactions page (list of orders)
- [x] Transaction details page
- [x] Wallet page (balance, funding)
- [x] Wallet funding flow

### Key Pages to Complete
| Page | Status | Note |
|------|--------|------|
| Landing | ✅ Complete | Live and styled |
| Login | ✅ Complete | Functional with auth |
| Signup | ✅ Complete | Full registration flow |
| Dashboard | ✅ Complete | Loads account context, bundles, orders, and wallet balance |
| Buy Data | ✅ Mostly Complete | Network/bundle selection works |
| Checkout | ✅ Complete | Recipient and payment selection with server-side payment verification |
| Profile / Settings | ✅ Complete | Profile overview is separate; account details are editable under Settings → Account |
| Transactions | ✅ Complete | Loads the signed-in customer's orders from the backend |
| Transaction Details | ✅ Complete | Shows an owned order and its payment/delivery status |
| Wallet | 🔄 Partial | Spendable balance, funding history, purchase ledger and wallet checkout are implemented; audited admin adjustments and refund ledger entries are available; live financial reconciliation remains |

### What's Left
- [x] Move personal-information editing into Settings → Account
- [ ] Complete remaining account preference actions
- [ ] Validate Paystack funding and order flows with configured provider credentials and deployed webhook
- [x] Add atomic wallet purchase debits and a transaction ledger
- [x] Add wallet refund credits and controlled Paystack refund workflow
- [x] Add dual-control audited administrative wallet adjustments
- [x] Add read-only wallet/payment/refund reconciliation checks
- [x] Add persisted security alerts for stale payments, repeated failures, uncertain fulfillment/refunds and wallet ledger mismatches

---

## Phase 3 — Backend Commerce 🔄 (Partially Implemented)

**Focus**: Core business logic for orders, payments, and wallets

### Objectives
- [x] Bundle database (Plan model exists)
- [x] Network management (structure ready)
- [x] Order creation, ownership, idempotency and customer history; advanced lifecycle verification remains
- [x] Paystack initialization, verification, signed webhook, and structured Payment records
- [x] Wallet funding credits, purchase debits, approved refunds and dual-control admin adjustments use integer-pesewa balances and ledger entries
- [x] Payment verification (Paystack webhook processing)
- [~] Data Mines and Techlink integration foundations exist; live credentials and delivery tests remain
- [~] Payment-to-fulfillment workflow and provider callbacks exist; full live end-to-end verification remains

### Current Implementation
- ✅ `/api/bundles` — List and create active bundles
- ✅ `/api/orders` — Create orders and serve authenticated history/details
- ✅ `/api/auth` — Registration, login, logout
- ✅ `/api/payments/paystack/webhook` — Verifies Paystack signatures and settles matching order or wallet funding
- ✅ `/api/wallets` — Authenticated spendable balance, funding initialization/verification, ledger history and atomic wallet-funded data purchases
- 🔄 `WalletAccount` + `WalletLedger` — Integer pesewa balances, idempotent entries, transactional updates and one-time migration of historical completed funding
- ✅ `Payment` model and payment service — Separate order-payment and wallet-funding records with reference, amount, currency, provider, status and verification timestamps
- 🔄 `/api/admin/payments` — Admin-only, read-only payment history with customer details, status/type filters and pagination
- 🔄 `/api/admin/finance/refunds` — Permission-scoped refund requests, separate-admin approval, Paystack submission, signed status webhooks and reconciliation; live provider workflow remains unverified
- 🔄 `/api/admin/finance/wallet-adjustments` — Dual-control credit/debit requests; approval atomically updates account, immutable ledger, adjustment state and audit record
- 🔄 `/api/admin/finance/reconciliation/*` — Read-only wallet balance/ledger, stale payment, funding-ledger, refund and paid-order/payment checks
- 🔄 `/api/admin/finance/security/*` — On-demand persisted anomaly scans for stale payments, repeated failed attempts, unresolved refunds, uncertain fulfillment and wallet mismatches
- 🔄 `/api/admin/administrators/:id/permissions` — Audited delegated finance permission assignment; full Admin role retains unrestricted access

### Order Processing Workflow (From plan.md section 50)

```
Customer selects bundle
    ↓
Enters recipient number
    ↓
Selects payment method
    ↓
Creates order (NEW → AWAITING_PAYMENT)
    ↓
Payment initiated
    ↓
Payment verified (webhook)
    ↓
Order becomes PAID
    ↓
Provider API receives request
    ↓
Order becomes PROCESSING
    ↓
Provider confirms delivery
    ↓
Order becomes COMPLETED
    ↓
Receipt generated
    ↓
Customer notified
```

### Database Models Needed
- `Plan` ✅ (exists)
- `Order` (partial)
- `User` ✅ (exists)
- `WalletAccount` ✅ (per-customer spendable balance stored as integer pesewas)
- `WalletLedger` 🔄 (funding credits, purchase debits, approved wallet refund credits and dual-control adjustments)
- `WalletAdjustment` 🔄 (reasoned credit/debit request, separate approver, applied/rejected state)
- `SecurityAlert` 🔄 (persisted, re-scannable operational anomaly signals)
- `Refund` 🔄 (order refund requests, approval history, Paystack references and provider status lifecycle)
- `WalletTransaction` (Paystack funding attempts and verification history)
- `Payment` ✅ (structured records for new order payments and wallet funding)
- `Receipt` (needs creation)
- `Provider` (needs creation)

---

## Phase 4 — Admin Platform 🔄 (Partially Implemented)

**Focus**: Building the administrative interface

### Objectives
- [x] Admin dashboard (overview, KPIs)
- [x] Order management (list, filter, view details; timeline enhancements remain)
- [x] Customer management (list, search, view profiles)
- [x] Bundle management (catalogue creation, status and provider mapping; pricing controls need further work)
- [ ] Network management (MTN, Telecel, AirtelTigo)
- [~] Provider monitoring and bundle mapping exist; secure provider configuration UI remains
- [~] Read-only payment history and filtering exist; payment actions and refunds remain disabled
- [x] Read-only wallet management (customer balances and ledger inspection)
- [ ] Audited wallet adjustments (still disabled pending a dedicated adjustment request/approval workflow)
- [x] Refund request and separate-administrator approval workflow
- [x] Paystack refund submission, signed status webhooks and provider reconciliation endpoints
- [x] Delegated finance staff permissions and Staff access administration page
- [x] Financial reporting includes successful partial/full refund records and legacy full refunds
- [~] Wallet order refunds are credited to the wallet ledger; live Paystack refund settlement and webhook configuration remain unverified
- [x] Support ticket management (inbox, replies and status changes)

### Admin Navigation Structure
```
ADMIN SIDEBAR

Overview

Orders
Customers
Bundles
Networks
Providers

Payments
Wallets
Refunds

Support

Announcements

Reports
Analytics

Security
Feature Access

Settings
```

### Current Status

🔄 **Partially Implemented** — The separate admin application, administrator authentication, overview, order/customer/bundle operations, provider monitoring and mapping, support inbox, reports, and audit-history foundations exist. A read-only payment history screen and API now exist. Read-only wallet administration now shows customer balances and wallet ledger history. Refund requests require a separate administrator to approve; wallet-paid order refunds credit the customer wallet transactionally, while Paystack refunds are submitted and finalized only after signed provider status events or reconciliation. Refund reservations prevent cumulative partial refunds from exceeding the paid order amount. Finance endpoints use explicit permission guards, and critical refund mutations write audit records in the same MongoDB transaction. Live Paystack refund processing and webhook configuration remain unverified. Dual-control wallet adjustments, administrator permission assignment, read-only financial reconciliation and on-demand security alert scans are implemented. Network management, announcements, system settings, automated scheduled scans, provider settlement reconciliation and broader system-event audit coverage remain incomplete. The payment list covers records created after this release; legacy order and funding records have not been backfilled. The presence of a screen or endpoint does not mean its live financial/provider workflow has been production-verified.

### Admin Dashboard KPIs
- Today's Sales (GH₵ amount)
- Total Orders (count)
- Successful Orders
- Processing Orders
- Failed Orders
- Popular bundles
- Network performance
- Payment summary
- Failed orders list
- Recent orders

---

## Phase 5 — Operational Features ❌ (Not Started)

**Focus**: Notifications, announcements, receipts, and monitoring

### Objectives
- [ ] Push notifications (order updates, payment status)
- [ ] Email notifications
- [ ] SMS notifications (optional, WhatsApp primary)
- [ ] Announcements system (admin can broadcast to users)
- [ ] Receipt generation (text, PDF, shareable)
- [ ] Reports (sales, performance, customer behavior)
- [ ] Expense tracking (cost of bundles vs selling price)
- [ ] Audit logs (all system events)
- [ ] Suspicious activity detection

### Notification Triggers
- Order payment received
- Order processing started
- Order completed
- Order failed
- Wallet funded
- Refund processed
- New announcement from admin

---

## Phase 6 — Hardening ❌ (Not Started)

**Focus**: Security, performance, and production readiness

### Objectives
- [ ] Security audit
- [ ] Rate limiting on all endpoints
- [ ] CSRF protection
- [ ] XSS prevention
- [ ] SQL injection prevention (using Mongoose)
- [ ] Input validation on all forms
- [ ] API authentication (verify JWT on all protected endpoints)
- [ ] HTTPS enforcement
- [ ] CORS configuration hardening
- [ ] Security headers (CSP, X-Frame-Options, etc.)
- [ ] Accessibility audit (WCAG 2.1 AA)
- [ ] Responsive testing (all screen sizes)
- [ ] Payment edge cases testing
- [ ] Provider failure handling and recovery
- [ ] Refund processing edge cases
- [ ] Performance optimization
- [ ] Error handling and user-friendly error messages
- [ ] Monitoring and alerting setup
- [ ] Database backups
- [ ] Deployment to production
- [ ] Privacy policy and terms

---

## Core MVP Workflow (Section 50 of plan.md)

The **most important workflow** that the entire MVP is built around:

```
CUSTOMER JOURNEY

Open CelluLite
    ↓
Login
    ↓
Dashboard (see balance, recent transactions)
    ↓
Buy Data
    ↓
Choose Network (MTN, Telecel, AirtelTigo)
    ↓
Choose Bundle (size, price, validity)
    ↓
Enter Recipient Number
    ↓
Choose Payment Method (Wallet, Mobile Money, Card)
    ↓
Confirm Purchase
    ↓
Payment Processing
    ↓
Backend verifies payment
    ↓
Order = PAID
    ↓
Provider API called
    ↓
Order = PROCESSING
    ↓
Provider confirms delivery
    ↓
Order = COMPLETED
    ↓
Wallet/Payment ledger updated
    ↓
Receipt generated
    ↓
Customer notified
```

**This workflow must work flawlessly before anything else.**

---

## Order Status Lifecycle (Section 14 of plan.md)

### Order Status
- `NEW` — Order created, awaiting payment
- `AWAITING_PAYMENT` — Waiting for customer to complete payment
- `PAID` — Payment verified, ready for provider
- `PROCESSING` — Sent to provider, awaiting delivery confirmation
- `COMPLETED` — Data delivered successfully
- `FAILED` — Order failed (payment or provider)
- `CANCELLED` — Customer or admin cancelled
- `REFUNDED` — Refund processed

### Payment Status
- `UNPAID` — No payment received
- `PENDING` — Payment initiated, awaiting confirmation
- `PAID` — Payment verified
- `FAILED` — Payment failed
- `REFUNDED` — Payment refunded

**Important**: Order status and payment status are independent. An order can be `PROCESSING` while payment is `PAID`.

---

## Key Files and Locations

### Frontend (packages/frontend)
- `app/page.tsx` — Landing page
- `app/login/page.tsx` — Login
- `app/signup/page.tsx` — Sign up
- `app/dashboard/page.tsx` — Dashboard
- `app/buy-data/page.tsx` — Buy data flow
- `app/checkout/checkout-form.tsx` — Checkout
- `app/profile/page.tsx` — Profile
- `app/lib/auth.ts` — Auth utilities
- `app/components/dashboard-shell.tsx` — Layout wrapper

### Backend (packages/backend)
- `src/index.js` — Server entry point
- `src/routes/auth.js` — Authentication endpoints
- `src/routes/plans.js` — Bundle/order endpoints
- `src/routes/payments.js` — Payment webhook
- `src/models/User.js` — User schema
- `src/models/Plan.js` — Plan/bundle schema
- `src/models/Order.js` — Order schema (partial)
- `src/db.js` — Database connection

### Configuration
- `docker-compose.yml` — Local MongoDB setup
- `.env.example` — Environment variables template
- `plan.md` — Complete product specification

---

## Technology Stack

### Frontend
- **Framework**: Next.js 15.5 with TypeScript
- **UI**: React 19, Tailwind CSS, Radix UI
- **State**: Zustand, React Query
- **Icons**: Lucide React
- **Validation**: Zod
- **Forms**: Custom form handling
- **Notifications**: Sonner (toast)

### Backend
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose
- **Authentication**: JWT (jsonwebtoken)
- **Hashing**: bcryptjs
- **Environment**: dotenv
- **Server**: Node.js
- **Dev**: Nodemon

### DevOps
- **Containerization**: Docker + Docker Compose
- **Package Manager**: Yarn workspaces
- **Linting**: ESLint
- **TypeScript**: v5.3.3

---

## Development Guidelines

### Adding New Features
1. Check the plan.md specification for the feature
2. Identify which phase it belongs to
3. Update the status in this roadmap
4. Create a feature branch: `feature/phase-X-feature-name`
5. Follow the existing code structure
6. Test thoroughly before merging

### Code Organization
- Frontend: Feature-based folder structure (pages, components, lib)
- Backend: Route-based with separate models and services
- Shared: Types and utilities where appropriate

### Testing Priority (Phase 6)
1. User registration and login
2. Order creation workflow
3. Payment verification
4. Wallet balance calculation
5. Refund processing
6. Provider integration edge cases

---

## Environment Setup

```bash
# Clone and setup
git clone https://github.com/Serkel-Whally/Hkup.git
cd Hkup

# Install dependencies
yarn install

# Setup environment
# Configure PAYSTACK_SECRET_KEY in the root .env file for Docker Compose.

# Run MongoDB (via Docker)
docker-compose up -d

# Start development
yarn dev

# Frontend: http://localhost:3000
# Backend: http://localhost:5000
```

---

## Next Steps (Immediate)

### High Priority (Complete Phase 2 & 3)
1. ✅ Dashboard — Loads real user data, orders, bundles, and wallet balance
2. ✅ Transactions page — Displays the signed-in user's orders
3. ✅ Transaction details — Shows an owned order and current lifecycle statuses
4. ✅ Wallet page — Shows backend balance and funding activity
5. ✅ Wallet funding flow — Initializes and verifies Paystack funding server-side
6. ❌ Complete order lifecycle and model for provider processing
7. ✅ Add wallet-funded checkout, atomic purchase debits and ledger history
8. ✅ Implement refund credits, admin wallet management and dual-control wallet adjustments
9. 🔄 Add scheduled reconciliation/security scans and verify all financial workflows against live provider test transactions
10. 🔄 Validate Paystack end-to-end with configured credentials and webhook configuration

### Medium Priority (Phase 4)
1. Build admin dashboard shell
2. Admin order management interface
3. Admin bundle/network management
4. Admin customer management

### Later (Phase 5 & 6)
1. Notifications and announcements
2. Receipt generation
3. 🔄 Security alert monitoring and financial reconciliation
4. Security audit and hardening
4. Performance optimization

---

**Last Updated**: 2026-12-08
**Current Phase**: Phase 2-3 (Customer UI & Backend Commerce)
**Status**: MVP in active development
