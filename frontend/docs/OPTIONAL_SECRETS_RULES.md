# Optional Secrets & Graceful Degradation Rules

Mandatory conventions for running `kathavaani-frontend` with or without external service keys (e.g., for local development and hackathons):

## 1. Non-Blocking Startup

- Never fail `src/lib/env.ts` parsing or crash React mount when optional external service keys (such as `VITE_CLERK_PUBLISHABLE_KEY`) are unset or set to placeholder values.
- Public and core UI routes must render normally out of the box without requiring external secrets.

## 2. Graceful UI Fallback

- When an unconfigured service (such as authentication or file storage) is accessed, display its service-specific user-friendly message from `src/lib/errors.ts` (e.g. `"Authentication is temporarily unavailable. Please try again shortly."`, `"File storage is temporarily unavailable. Please try again in a moment."`).
- Never expose missing env var names, key names, or stack traces in user-facing UI.
