import { z } from "zod";

const PLACEHOLDER_CLERK_KEY = "pk_test_your_clerk_publishable_key";

const envSchema = z.object({
  VITE_CLERK_PUBLISHABLE_KEY: z.string().optional().default(""),
  VITE_API_BASE_URL: z.url().default("http://localhost:8000/v1"),
  // === HACKATHON_TEST_MODE_START ===
  VITE_TEST_MODE: z.string().optional().default("false"),
  // === HACKATHON_TEST_MODE_END ===
});

export const env = envSchema.parse({
  VITE_CLERK_PUBLISHABLE_KEY: import.meta.env.VITE_CLERK_PUBLISHABLE_KEY ?? "",
  VITE_API_BASE_URL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/v1",
  // === HACKATHON_TEST_MODE_START ===
  VITE_TEST_MODE: import.meta.env.VITE_TEST_MODE ?? "false",
  // === HACKATHON_TEST_MODE_END ===
});

export const isClerkConfigured =
  env.VITE_CLERK_PUBLISHABLE_KEY.trim().length > 0 &&
  env.VITE_CLERK_PUBLISHABLE_KEY !== PLACEHOLDER_CLERK_KEY;

// === HACKATHON_TEST_MODE_START ===
export const isTestMode = env.VITE_TEST_MODE.trim().toLowerCase() === "true";
export const TEST_MODE_USER_ID = "dev-user-hackathon";
export const TEST_MODE_TOKEN = `mock-token-${TEST_MODE_USER_ID}`;
// === HACKATHON_TEST_MODE_END ===
