# Stripe Payment Integration — Preparation & Policy Questions

## Current Inspection
- No payment database model, Stripe SDK, or payment API routes currently exist in `backend/` or `frontend/`.

## Proposed Architecture (Stripe Test Mode)
- **Backend-only secrets**: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` in `backend/.env` (never exposed to `frontend/`).
- **Frontend public key**: `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` in `frontend/.env.local` (if Stripe Elements/Checkout redirect is used).
- **Database**: Add a `Payment` model linked to `BorrowRequest` / `User` storing `stripeSessionId` / `stripePaymentIntentId`, `amount`, `currency`, `status` (`PENDING`, `PAID`, `FAILED`, `REFUNDED`), and `purpose`.
- **Verification**: Never trust frontend redirect success; verify payment exclusively via signed Stripe webhook (`POST /api/webhooks/stripe` using `express.raw({ type: "application/json" })` + `stripe.webhooks.constructEvent`) with idempotency checks.

## Missing Payment-Policy Decisions (Confirmation Required)
Before implementing checkout or charge logic, please confirm:
1. **What event requires payment?** (e.g., refundable security deposit before borrowing, late-return fine, damaged/lost equipment replacement fee)
2. **Fee amounts & calculation**: Fixed deposit per item, daily overdue fine rate, or staff-entered damage/loss amount?
3. **Currency**: e.g., `usd` or `bdt`?
4. **Refunds**: Should security deposits be automatically refunded on `GOOD` return?
