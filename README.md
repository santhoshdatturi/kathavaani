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
