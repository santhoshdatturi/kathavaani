import { type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from "react";
import { CheckIcon, LanguagesIcon, Loader2Icon, ShieldCheckIcon, StoreIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useUpdatePreferences } from "@/hooks/use-preferences";
import { SUPPORTED_LANGUAGES, type SupportedLanguageCode } from "@/lib/languages";
import { cn } from "@/lib/utils";
import { UPI_ID_REGEX, type UserPreferences } from "@/lib/validations/preferences";

interface OnboardingFlowProps {
  initialPreferences?: UserPreferences;
  mode?: "onboarding" | "settings";
  onCompleted?: () => void;
}

type TextPreferenceField = "shop_name" | "upi_id";

const INPUT_SAVE_DEBOUNCE_MS = 600;
const SAVED_BADGE_DURATION_MS = 2000;

export function OnboardingFlow({
  initialPreferences,
  mode = "onboarding",
  onCompleted,
}: OnboardingFlowProps) {
  const [selectedLanguage, setSelectedLanguage] = useState<SupportedLanguageCode>(
    initialPreferences?.preferred_language ?? "en",
  );
  const [recordingConsent, setRecordingConsent] = useState<boolean>(
    initialPreferences?.voice_recording_consent ?? false,
  );
  const [shopName, setShopName] = useState<string>(initialPreferences?.shop_name ?? "");
  const [upiId, setUpiId] = useState<string>(initialPreferences?.upi_id ?? "");
  const [shopError, setShopError] = useState<string | null>(null);
  const [upiError, setUpiError] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);

  const isOnboarding = mode === "onboarding";
  const updatePreferences = useUpdatePreferences();

  const lastSavedRef = useRef<Record<TextPreferenceField, string>>({
    shop_name: (initialPreferences?.shop_name ?? "").trim(),
    upi_id: (initialPreferences?.upi_id ?? "").trim(),
  });
  const fieldTimersRef = useRef<
    Partial<Record<TextPreferenceField, ReturnType<typeof setTimeout>>>
  >({});
  const savedBadgeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const timers = fieldTimersRef.current;
    return () => {
      if (timers.shop_name) clearTimeout(timers.shop_name);
      if (timers.upi_id) clearTimeout(timers.upi_id);
      if (savedBadgeTimerRef.current) clearTimeout(savedBadgeTimerRef.current);
    };
  }, []);

  function markSaved() {
    if (savedBadgeTimerRef.current) clearTimeout(savedBadgeTimerRef.current);
    setJustSaved(true);
    savedBadgeTimerRef.current = setTimeout(() => {
      setJustSaved(false);
    }, SAVED_BADGE_DURATION_MS);
  }

  function clearFieldTimer(field: TextPreferenceField) {
    const timer = fieldTimersRef.current[field];
    if (timer) {
      clearTimeout(timer);
      fieldTimersRef.current[field] = undefined;
    }
  }

  function commitTextField(field: TextPreferenceField, rawValue: string, showInvalidError = false) {
    const trimmed = rawValue.trim();
    if (field === "upi_id") {
      if (trimmed && !UPI_ID_REGEX.test(trimmed)) {
        if (showInvalidError) {
          setUpiError("Enter a valid UPI ID (e.g. srisai@okicici).");
        }
        return;
      }
      setUpiError(null);
    }

    const previousSaved = lastSavedRef.current[field];
    if (trimmed === previousSaved) return;
    lastSavedRef.current[field] = trimmed;

    updatePreferences.mutate(
      { [field]: trimmed || null },
      {
        onSuccess: (updated) => {
          lastSavedRef.current[field] = (updated[field] ?? "").trim();
          markSaved();
        },
        onError: () => {
          lastSavedRef.current[field] = previousSaved;
        },
      },
    );
  }

  function scheduleTextFieldSave(field: TextPreferenceField, value: string) {
    if (isOnboarding) return;
    clearFieldTimer(field);
    fieldTimersRef.current[field] = setTimeout(() => {
      commitTextField(field, value);
    }, INPUT_SAVE_DEBOUNCE_MS);
  }

  function flushTextFieldSave(field: TextPreferenceField, value: string) {
    if (isOnboarding) return;
    clearFieldTimer(field);
    commitTextField(field, value, true);
  }

  function handleConsentToggle() {
    const prevConsent = recordingConsent;
    const nextConsent = !prevConsent;
    setRecordingConsent(nextConsent);

    if (isOnboarding) return;

    updatePreferences.mutate(
      { voice_recording_consent: nextConsent },
      {
        onSuccess: markSaved,
        onError: () => {
          setRecordingConsent(prevConsent);
        },
      },
    );
  }

  function handleLanguageSelect(nextLanguage: SupportedLanguageCode) {
    if (nextLanguage === selectedLanguage) return;
    const prevLanguage = selectedLanguage;
    setSelectedLanguage(nextLanguage);

    if (isOnboarding) return;

    updatePreferences.mutate(
      { preferred_language: nextLanguage },
      {
        onSuccess: markSaved,
        onError: () => {
          setSelectedLanguage(prevLanguage);
        },
      },
    );
  }

  function handleSettingsInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!isOnboarding && event.key === "Enter") {
      event.preventDefault();
      event.currentTarget.blur();
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isOnboarding) return;

    const trimmedShop = shopName.trim();
    const trimmedUpi = upiId.trim();
    if (!trimmedShop) {
      setShopError("Shop name is required for payment reminders and QR receipts.");
      return;
    }
    setShopError(null);
    if (!trimmedUpi) {
      setUpiError("UPI ID is required to generate payment QR codes (e.g. srisai@okicici).");
      return;
    }
    if (!UPI_ID_REGEX.test(trimmedUpi)) {
      setUpiError("Enter a valid UPI ID (e.g. srisai@okicici).");
      return;
    }
    setUpiError(null);
    updatePreferences.mutate(
      {
        preferred_language: selectedLanguage,
        onboarding_completed: true,
        voice_recording_consent: recordingConsent,
        shop_name: trimmedShop || null,
        upi_id: trimmedUpi || null,
      },
      {
        onSuccess: () => {
          onCompleted?.();
        },
      },
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mx-auto w-full max-w-4xl space-y-5 pb-20 sm:space-y-6"
    >
      <header className="flex items-start justify-between gap-4">
        <div className="space-y-1.5">
          {isOnboarding && (
            <div className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
              Workspace setup
            </div>
          )}
          <h1 className="font-sans text-2xl font-bold tracking-tight text-balance sm:text-3xl">
            {isOnboarding ? "Set up your shop ledger" : "Preferences"}
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
            {isOnboarding
              ? "Add your shop UPI details, voice privacy setting, and preferred language."
              : "Manage your shop payment details, voice storage, and preferred language."}
          </p>
        </div>

        {!isOnboarding && (
          <div
            role="status"
            aria-live="polite"
            className="flex min-h-8 shrink-0 items-center justify-end"
          >
            {updatePreferences.isPending ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
                <Loader2Icon className="size-3.5 animate-spin" aria-hidden="true" />
                Saving...
              </span>
            ) : justSaved ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                <CheckIcon className="size-3.5" aria-hidden="true" />
                Saved
              </span>
            ) : null}
          </div>
        )}
      </header>

      <section className="rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-xs sm:p-6">
        <div className="space-y-5">
          <div className="flex items-start gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <StoreIcon className="size-4.5" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-foreground text-balance">
                Shop & UPI details
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
                Used to brand payment reminders and generate customer UPI QR codes.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="pref-shop-name" className="block text-sm font-medium text-foreground">
                Shop / Business name{isOnboarding ? " *" : ""}
              </label>
              <Input
                id="pref-shop-name"
                name="shop_name"
                value={shopName}
                placeholder="e.g. Sri Sai Kirana"
                autoComplete="organization"
                enterKeyHint={isOnboarding ? "next" : "done"}
                className="h-11 rounded-xl"
                aria-invalid={Boolean(shopError)}
                aria-describedby={shopError ? "pref-shop-error" : undefined}
                onKeyDown={handleSettingsInputKeyDown}
                onChange={(e) => {
                  const nextValue = e.target.value;
                  setShopName(nextValue);
                  if (shopError) setShopError(null);
                  scheduleTextFieldSave("shop_name", nextValue);
                }}
                onBlur={() => flushTextFieldSave("shop_name", shopName)}
              />
              {shopError && (
                <p id="pref-shop-error" role="alert" className="text-xs text-destructive">
                  {shopError}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="pref-upi-id" className="block text-sm font-medium text-foreground">
                UPI ID{isOnboarding ? " *" : ""}
              </label>
              <Input
                id="pref-upi-id"
                name="upi_id"
                value={upiId}
                placeholder="e.g. srisai@okicici"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                inputMode="email"
                enterKeyHint="done"
                className="h-11 rounded-xl"
                aria-invalid={Boolean(upiError)}
                aria-describedby={upiError ? "pref-upi-error" : "pref-upi-hint"}
                onKeyDown={handleSettingsInputKeyDown}
                onChange={(e) => {
                  const nextValue = e.target.value;
                  setUpiId(nextValue);
                  if (upiError) setUpiError(null);
                  scheduleTextFieldSave("upi_id", nextValue);
                }}
                onBlur={() => flushTextFieldSave("upi_id", upiId)}
              />
              {upiError ? (
                <p id="pref-upi-error" role="alert" className="text-xs text-destructive">
                  {upiError}
                </p>
              ) : (
                <p id="pref-upi-hint" className="text-xs text-muted-foreground">
                  Used only to build scannable payment QR links.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-xs sm:p-6">
        <div className="flex items-start justify-between gap-4 sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <ShieldCheckIcon className="size-4.5" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="voice-consent-toggle"
                className="block cursor-pointer text-base font-semibold text-foreground text-balance"
              >
                Save voice recordings with transactions
              </label>
              <p
                id="voice-consent-description"
                className="text-sm leading-relaxed text-muted-foreground text-pretty"
              >
                Keep the original audio attached to each saved entry so you can verify amounts
                later.
              </p>
            </div>
          </div>

          <button
            id="voice-consent-toggle"
            type="button"
            role="switch"
            aria-checked={recordingConsent}
            aria-describedby="voice-consent-description"
            onClick={handleConsentToggle}
            className={cn(
              "relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border border-transparent transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              recordingConsent ? "bg-primary" : "bg-muted",
            )}
          >
            <span
              className={cn(
                "pointer-events-none block size-5 rounded-full bg-background shadow-xs transition-transform",
                recordingConsent ? "translate-x-6" : "translate-x-1",
              )}
            />
          </button>
        </div>
      </section>

      <fieldset className="rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-xs sm:p-6">
        <legend className="sr-only">Preferred language</legend>
        <div className="flex items-start gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <LanguagesIcon className="size-4.5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-foreground text-balance">
              Preferred language
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
              Used for payment reminders and as a fallback hint when AI voice detection is unsure.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
          {SUPPORTED_LANGUAGES.map((lang) => {
            const isSelected = selectedLanguage === lang.code;
            return (
              <label key={lang.code} className="block cursor-pointer">
                <input
                  type="radio"
                  name="preferred_language"
                  value={lang.code}
                  checked={isSelected}
                  onChange={() => handleLanguageSelect(lang.code)}
                  className="peer sr-only"
                />
                <span
                  className={cn(
                    "flex min-h-14 items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring",
                    isSelected
                      ? "border-primary bg-primary/10 text-foreground ring-1 ring-primary"
                      : "border-border bg-background text-foreground hover:bg-accent",
                  )}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{lang.nativeName}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {lang.englishName}
                    </span>
                  </span>
                  {isSelected && (
                    <CheckIcon className="size-4 shrink-0 text-primary" aria-hidden="true" />
                  )}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {isOnboarding && (
        <div className="flex justify-end pt-1">
          <Button
            type="submit"
            size="lg"
            className="min-h-12 w-full rounded-xl px-6 text-base font-semibold sm:w-auto sm:min-w-44"
            disabled={updatePreferences.isPending}
          >
            {updatePreferences.isPending ? (
              <>
                <Loader2Icon className="mr-2 size-4 animate-spin" aria-hidden="true" />
                Saving
              </>
            ) : (
              <>
                <CheckIcon className="mr-2 size-4" aria-hidden="true" />
                Save & Continue
              </>
            )}
          </Button>
        </div>
      )}
    </form>
  );
}
