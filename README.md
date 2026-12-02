# Khatha Vaani

Voice-first digital credit (*khata*) ledger for shopkeepers to manage customer credit, supplier payables, multilingual voice commands, AI payment reminder drafting, and UPI QR collection cards.

This repository bundles the full application (`frontend/` and `backend/`) with a unified Docker Compose setup so the entire stack runs with a single command.

## Architecture

- **`postgres`** — PostgreSQL 16 database with persistent `postgres_data` volume
- **`migrate`** — One-shot Alembic migration runner (`alembic upgrade head`)
- **`backend`** — FastAPI async REST API (`http://localhost:8000`, Swagger UI at `http://localhost:8000/docs`, health at `/health`)
- **`frontend`** — React SPA served via unprivileged Nginx (`http://localhost:8080`, health at `/healthz`)

## Quick Start (Docker Compose)

Run from the root of `kathavaani`:

1. *(Optional)* Copy `.env.example` to `.env` to provide Clerk, Gemini, and optional S3 credentials:

   ```bash
   # macOS / Linux / PowerShell
   cp .env.example .env

   # Windows Command Prompt (cmd.exe)
   copy .env.example .env
   ```

   > The stack also boots without `.env` using local PostgreSQL defaults; authentication, AI voice/reminders, and S3 file uploads require their respective keys in `.env`.

2. Build and start all services in one command:

   ```bash
   docker compose up --build
   ```

   Or run detached in the background:

   ```bash
   docker compose up -d --build
   ```

3. Open the app:
   - **Frontend URL**: `http://localhost:8080`
   - **Backend URL**: `http://localhost:8000`
   - **Backend API / Docs**: `http://localhost:8000/docs`
   - **Backend Health**: `http://localhost:8000/health`

4. Stop services (and optionally remove the database volume with `-v`):

   ```bash
   docker compose down
   ```

## Component Documentation

- [Frontend README](frontend/README.md) & [Frontend Features](frontend/docs/FEATURES.md)
- [Backend README](backend/README.md) & [Backend Features](backend/docs/FEATURES.md)

## Evaluation & Deployment Modes

`compose.yaml` defaults to **Test / Evaluation Mode** (`ENV=development`, `VITE_TEST_MODE=true`) so the full app works immediately after `docker compose up --build` with no external API keys.

### 1. Test Mode (Default — No Auth, Manual Entry)

No `.env` file is required. Run:

```bash
docker compose up --build
```

- Opens at `http://localhost:8080` with **Use Demo** / **Continue to App** on the home screen (no Clerk sign-in).
- Uses a fixed test user (`dev-user-hackathon`) stored in the PostgreSQL `users` table (language, onboarding, shop name, and UPI preferences persist across reloads).
- On startup, `migrate` runs `alembic upgrade head` and [`scripts/seed_demo.py`](scripts/seed_demo.py) to prefill the demo user's preferences and seed sample customers, suppliers, and transactions into a fresh database (set `SEED_DEMO_DATA=false` to skip seeding).
- All manual workflows (customers, suppliers, transactions, dashboard, history, settings) work without Clerk, Gemini, or S3 keys.

### 2. Test Mode + Voice / Mic (Gemini Key Only)

To test the microphone and AI voice/reminder features without setting up Clerk authentication, create a `.env` file next to `compose.yaml` with only your Gemini key:

```env
ENV=development
VITE_TEST_MODE=true
GEMINI_API_KEY=your_gemini_api_key
```

Then rebuild and start:

```bash
docker compose up --build
```

### 3. Production / Full Mode (Real Clerk + Secrets)

To run with real Clerk authentication (which disables `mock-token-` auth on the backend when `ENV=production`), create a `.env` file next to `compose.yaml`:

```env
ENV=production
VITE_TEST_MODE=false

# Clerk Authentication
VITE_CLERK_PUBLISHABLE_KEY=pk_live_or_test_...
CLERK_PUBLISHABLE_KEY=pk_live_or_test_...
CLERK_SECRET_KEY=sk_live_or_test_...
CLERK_JWT_KEY=

# Google Gemini AI (Voice & Reminders)
GEMINI_API_KEY=your_gemini_api_key

# Optional: AWS S3 Storage (Voice notes & customer photos)
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_S3_BUCKET_NAME=kathavaani-storage
```

Because `VITE_*` variables are baked into the frontend bundle at build time, always include `--build` when changing `VITE_TEST_MODE` or `VITE_CLERK_PUBLISHABLE_KEY`:

```bash
docker compose up --build
```
