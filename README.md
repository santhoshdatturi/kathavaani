# Khatha Vaani Frontend

Web client for **Khatha Vaani**, a voice-first digital credit (_khata_) ledger for shopkeepers to track customer credit, supplier payables, voice entries, and UPI payment reminders.

## Tech Stack

- **Framework**: React 19, TypeScript, React Router (`react-router` v8)
- **Tooling & Bundler**: Vite+ (`vite-plus`, bundled in `devDependencies`) for dev server, bundling, formatting, linting (`oxlint`), type-checking, and Vitest test execution, managed with `bun`
- **Styling & UI**: Tailwind CSS v4, Base UI / shadcn components, Lucide icons, `next-themes`, `sonner`
- **Data & Forms**: TanStack Query (`@tanstack/react-query`), `react-hook-form`, `zod`
- **Charts & QR**: Recharts, `qrcode`
- **Authentication**: Clerk (`@clerk/react`, `@clerk/themes`)

## Features & Routes

- **Public & Auth (`src/pages/auth-page.tsx`, `src/App.tsx`)**
  - `/` — Landing page
  - `/sign-in/*` & `/sign-up/*` — Branded in-app Clerk `<SignIn />` and `<SignUp />` path routing wired via `ClerkWithRouter`
- **Authenticated Workspace (gated by `SignedInGate` & onboarding completion)**
  - `/ledger` — Customer & Supplier ledger tabs, search across name/alias/phone, party creation, and floating multi-language voice command recorder
  - `/dashboard` — Collection/payable KPIs, daily cashflow bar chart, receivables vs. payables breakdown, and top parties
  - `/history` — Chronological ledger activity feed with audio note playback
  - `/customers/:customerId` & `/suppliers/:supplierId` — Party balance, entry history, manual/voice transactions, and UPI QR + payment reminder drafting
  - `/settings` — Preferences page with instant partial auto-save for Shop & UPI details, voice recording consent, and preferred language (13 supported languages, used for customer reminders and AI voice fallback)

## Project Structure

```text
kathavaani-frontend/
├── scripts/               # Asset generation scripts (brand logo)
├── src/
│   ├── components/        # Workspace shell, dialogs, party views, Clerk router, UI primitives (ui/)
│   ├── hooks/             # TanStack Query & API client hooks
│   ├── lib/               # API client, env validation, language metadata, formatting, QR & error helpers
│   ├── pages/             # Route-level views (auth, dashboard, history, party detail, settings)
│   ├── App.tsx            # Authenticated & public route tree
│   └── main.tsx           # App entry point and providers
├── .dockerignore
├── .env.example
├── Dockerfile
├── nginx.conf
├── package.json
└── vite.config.ts
```

## Setup & Run

Run all commands from the root of `kathavaani-frontend`:

1. Install dependencies:

   ```bash
   bun install
   ```

2. Create `.env` from `.env.example`:

   ```bash
   # macOS / Linux / PowerShell
   cp .env.example .env

   # Windows Command Prompt (cmd.exe)
   copy .env.example .env
   ```

   Configure your environment variables in `.env`:

   | Variable                     | Description                           | Default                    |
   | ---------------------------- | ------------------------------------- | -------------------------- |
   | `VITE_CLERK_PUBLISHABLE_KEY` | Clerk publishable key for in-app auth | `""`                       |
   | `VITE_API_BASE_URL`          | Base URL for the backend v1 REST API  | `http://localhost:8000/v1` |

3. Start the local development server (`http://localhost:5173`):

   ```bash
   bun dev
   ```

## Common Commands

Run from the root of `kathavaani-frontend` (all tools are installed locally via `bun install`):

```bash
# Format, lint, and type-check
bun check --fix
bun check
bun fmt
bun lint

# Run TypeScript check and build production bundle
bun build

# Run unit tests (via local Vite+ Vitest runner)
bun vp test run

# Preview built production bundle
bun preview

# Regenerate brand logo assets
bun generate:logo
```

## Run with Docker

Run from the root of `kathavaani-frontend` (serves the built SPA via unprivileged Nginx on port `8080`, health check at `/healthz`):

```bash
# Build production image with public compile-time Vite variables
docker build --build-arg VITE_CLERK_PUBLISHABLE_KEY=pk_test_your_clerk_publishable_key --build-arg VITE_API_BASE_URL=http://localhost:8000/v1 -t kathavaani-frontend .

# Run container
docker run --rm -p 8080:8080 kathavaani-frontend
```
