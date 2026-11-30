export const SUPPORTED_LANGUAGE_CODES = [
  "en",
  "te",
  "hi",
  "ta",
  "kn",
  "ml",
  "bn",
  "mr",
  "gu",
  "pa",
  "or",
  "as",
  "ur",
] as const;

export type SupportedLanguageCode = (typeof SUPPORTED_LANGUAGE_CODES)[number];

export interface LanguageMetadata {
  code: SupportedLanguageCode;
  englishName: string;
  nativeName: string;
}

const LANGUAGE_LABELS: Record<SupportedLanguageCode, Omit<LanguageMetadata, "code">> = {
  en: { englishName: "English", nativeName: "English" },
  te: { englishName: "Telugu", nativeName: "తెలుగు" },
  hi: { englishName: "Hindi", nativeName: "हिन्दी" },
  ta: { englishName: "Tamil", nativeName: "தமிழ்" },
  kn: { englishName: "Kannada", nativeName: "ಕನ್ನಡ" },
  ml: { englishName: "Malayalam", nativeName: "മലയാളം" },
  bn: { englishName: "Bengali", nativeName: "বাংলা" },
  mr: { englishName: "Marathi", nativeName: "मराठी" },
  gu: { englishName: "Gujarati", nativeName: "ગુજરાતી" },
  pa: { englishName: "Punjabi", nativeName: "ਪੰਜਾਬੀ" },
  or: { englishName: "Odia", nativeName: "ଓଡ଼ିଆ" },
  as: { englishName: "Assamese", nativeName: "অসমীয়া" },
  ur: { englishName: "Urdu", nativeName: "اردو" },
};

export const SUPPORTED_LANGUAGES: ReadonlyArray<LanguageMetadata> = SUPPORTED_LANGUAGE_CODES.map(
  (code) => ({
    code,
    ...LANGUAGE_LABELS[code],
  }),
);
