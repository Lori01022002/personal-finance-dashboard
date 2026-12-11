# Velior – Personal Finance Dashboard

Velior is a personal finance web app that brings accounts, transactions, recurring payments and spending insights together in one dashboard. It is built as a mobile-friendly progressive web app (PWA) with a Supabase backend, and it is prepared for an App Store release.

Designed and developed by **Lorenzo Ottaviani**, from the first prototype (June 2026) to the current version (v2.19).

> The interface is in Italian.

## Features

**Core (enabled in the launch edition)**
- **Accounts:** up to 4 accounts and cards per user, with an overview of balances and available funds.
- **Transactions:** income and expenses by category, with rules that categorise new transactions automatically.
- **Recurring payments and calendar:** subscriptions, instalments and upcoming payments, with an expected balance.
- **Multi-currency:** EUR, USD, GBP, CHF, AUD, CAD and JPY.
- **Notifications:** alerts for budgets, goals and accounts going negative.
- **Light, dark and system themes.**
- **Demo mode** to try the app without creating an account.

**Built, hidden in the launch edition** (behind feature flags in `src/config/features.ts`)
- Import of bank statements from CSV, PDF or images, with OCR and dedicated parsers for UniCredit and Revolut statements.
- Monthly budgets by category, savings goals, investments and statistics.

**Security, privacy and administration**
- Authentication with Supabase; each user can only access their own data (row-level security).
- Login security emails sent by a Supabase Edge Function.
- GDPR privacy centre: data export (ZIP), portability and deletion requests, with an admin workflow.
- Admin dashboard and support ticket system.
- Security headers configured on Vercel.

## Tech stack

| Area | Tools |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS |
| Backend | Supabase (PostgreSQL, Auth, Edge Functions) |
| Documents | pdf.js and Tesseract.js (statement import), jsPDF (exports) |
| Hosting | Vercel, PWA with service worker |

## Project structure

```
src/
  pages/        Landing, authentication, dashboard, demo, admin and legal pages
  components/   Reusable UI components
  config/       App information, feature flags and plan limits
  lib/          Supabase client and login security
supabase/
  *.sql         Database schema and migrations, one file per release
  functions/    Edge Functions (GDPR portability, login security email)
public/         PWA manifest, service worker and icons
docs/
  release-notes/  Release notes of every version
```

## Run it locally

Requirements: Node.js 22 and a Supabase project.

```bash
npm install
cp .env.example .env    # then add your Supabase URL and publishable key
npm run dev
```

To set up the database, run `supabase/schema.sql` and then the migration files in the `supabase` folder in version order.

To build for production:

```bash
npm run build
```

## Status

The app is complete and working. The public link is currently offline. Legal details (company name, contacts and domain) in `src/config/appInfo.ts` are placeholders to fill in before a public launch.
