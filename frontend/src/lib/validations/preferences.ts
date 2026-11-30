import { z } from "zod";
import { SUPPORTED_LANGUAGE_CODES } from "@/lib/languages";

export const UPI_ID_REGEX = /^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9.-]{2,}$/;

export const supportedLanguageSchema = z.enum(SUPPORTED_LANGUAGE_CODES);

export const userPreferencesSchema = z.object({
  preferred_language: supportedLanguageSchema,
  onboarding_completed: z.boolean(),
  voice_recording_consent: z.boolean(),
  shop_name: z.string().nullable(),
  upi_id: z.string().nullable(),
});

export const userPreferencesUpdateSchema = userPreferencesSchema.partial();

export type UserPreferences = z.infer<typeof userPreferencesSchema>;
export type UserPreferencesUpdate = z.infer<typeof userPreferencesUpdateSchema>;
