import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  BellRingIcon,
  CheckIcon,
  CopyIcon,
  DownloadIcon,
  Loader2Icon,
  MicIcon,
  PauseIcon,
  PlayIcon,
  QrCodeIcon,
  SendIcon,
  SquareIcon,
  XIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSpacebarToggle } from "@/hooks/use-spacebar-toggle";
import { formatINR } from "@/lib/format";
import { buildUpiPaymentUri, generateUpiQrDataUrl } from "@/lib/upi-qr";
import { cn } from "@/lib/utils";

type ReminderScenarioKey = "partial" | "full";
type ReminderDemoStep = "idle" | "recording" | "analyzing" | "modal";

interface ReminderScenario {
  key: ReminderScenarioKey;
  tabLabel: string;
  spokenPhrase: string;
  customerName: string;
  customerPhone: string;
  avatarSrc: string;
  totalBalance: number;
  defaultQrAmount: string;
  shopName: string;
  upiId: string;
}

const REMINDER_SCENARIOS: Record<ReminderScenarioKey, ReminderScenario> = {
  partial: {
    key: "partial",
    tabLabel: "Partial amount",
    spokenPhrase: "Ask Ramesh for 500 from his balance",
    customerName: "Ramesh Kumar",
    customerPhone: "+91 98480 12345",
    avatarSrc: "/demo/demo-customer.jpg",
    totalBalance: 1700,
    defaultQrAmount: "500",
    shopName: "Lakshmi Kirana",
    upiId: "lakshmi.kirana@upi",
  },
  full: {
    key: "full",
    tabLabel: "Full amount",
    spokenPhrase: "Send a full balance reminder to Anita",
    customerName: "Anita Devi",
    customerPhone: "+91 98482 33445",
    avatarSrc: "/demo/demo-customer-2.jpg",
    totalBalance: 3450,
    defaultQrAmount: "3450",
    shopName: "Lakshmi Kirana",
    upiId: "lakshmi.kirana@upi",
  },
};

const LIVE_BARS = [0.45, 0.85, 0.65, 1.0, 0.7, 0.9, 0.5] as const;

const STEP_DURATIONS_MS: Record<ReminderDemoStep, number> = {
  idle: 700,
  recording: 3000,
  analyzing: 850,
  modal: 3800,
};

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function HomeRemindersSection() {
  const stageRef = useRef<HTMLDivElement>(null);
  const amountInputId = useId();
  const [scenarioKey, setScenarioKey] = useState<ReminderScenarioKey>("partial");
  const [step, setStep] = useState<ReminderDemoStep>("recording");
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [visibleWordCount, setVisibleWordCount] = useState(1);
  const [tick, setTick] = useState(0);
  const [qrAmounts, setQrAmounts] = useState<Record<ReminderScenarioKey, string>>({
    partial: REMINDER_SCENARIOS.partial.defaultQrAmount,
    full: REMINDER_SCENARIOS.full.defaultQrAmount,
  });
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [isPaused, setIsPaused] = useState(() => {
    if (typeof window === "undefined") {
      return false;
    }
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  const scenario = REMINDER_SCENARIOS[scenarioKey];
  const spokenWords = scenario.spokenPhrase.split(" ");
  const qrAmountInput = qrAmounts[scenarioKey];
  const trimmedQrInput = qrAmountInput.trim();
  const parsedRequested = /^\d+(\.\d{1,2})?$/.test(trimmedQrInput)
    ? Number.parseFloat(trimmedQrInput)
    : Number.NaN;
  const requestedAmount =
    Number.isFinite(parsedRequested) && parsedRequested > 0 ? parsedRequested : null;

  const togglePaused = useCallback(() => {
    setIsPaused((prev) => !prev);
  }, []);

  useSpacebarToggle(stageRef, togglePaused);

  // Generate live UPI QR code whenever scenario or editable QR amount changes
  useEffect(() => {
    let active = true;
    const uri = buildUpiPaymentUri({
      upiId: scenario.upiId,
      shopName: scenario.shopName,
      amount: requestedAmount,
      note: `Katha due - ${scenario.customerName}`,
    });

    generateUpiQrDataUrl(uri)
      .then((dataUrl) => {
        if (active) {
          setQrDataUrl(dataUrl);
        }
      })
      .catch(() => {
        if (active) {
          setQrDataUrl(null);
        }
      });

    return () => {
      active = false;
    };
  }, [scenario.upiId, scenario.shopName, scenario.customerName, requestedAmount]);

  useEffect(() => {
    if (isPaused) {
      return;
    }

    const timeout = window.setTimeout(() => {
      if (step === "idle") {
        setRecordingSeconds(0);
        setVisibleWordCount(1);
        setStep("recording");
      } else if (step === "recording") {
        setVisibleWordCount(spokenWords.length);
        setStep("analyzing");
      } else if (step === "analyzing") {
        setStep("modal");
      } else {
        setScenarioKey((prev) => (prev === "partial" ? "full" : "partial"));
        setRecordingSeconds(0);
        setVisibleWordCount(1);
        setStep("idle");
      }
    }, STEP_DURATIONS_MS[step]);

    return () => window.clearTimeout(timeout);
  }, [step, isPaused, scenarioKey, spokenWords.length]);

  useEffect(() => {
    if (step !== "recording" || isPaused) {
      return;
    }

    const secInterval = window.setInterval(() => {
      setRecordingSeconds((prev) => (prev < 3 ? prev + 1 : 3));
    }, 950);

    const wordStepMs = Math.max(220, Math.floor(2400 / Math.max(1, spokenWords.length)));
    const wordInterval = window.setInterval(() => {
      setVisibleWordCount((prev) => (prev < spokenWords.length ? prev + 1 : prev));
    }, wordStepMs);

    const waveInterval = window.setInterval(() => {
      setTick((prev) => prev + 1);
    }, 140);

    return () => {
      window.clearInterval(secInterval);
      window.clearInterval(wordInterval);
      window.clearInterval(waveInterval);
    };
  }, [step, isPaused, spokenWords.length]);

  function handleSelectScenario(nextKey: ReminderScenarioKey) {
    setScenarioKey(nextKey);
    setRecordingSeconds(0);
    setVisibleWordCount(1);
    setStep(isPaused ? "modal" : "recording");
  }

  return (
    <section className="border-t border-border/70 py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left column */}
          <div className="min-w-0 space-y-5 lg:col-span-6">
            <div className="space-y-2.5">
              <p className="inline-flex items-center gap-2 font-sans text-xs font-semibold uppercase tracking-widest text-primary">
                <BellRingIcon className="size-3.5" aria-hidden="true" />
                <span>Collect faster</span>
              </p>
              <h2 className="font-sans text-2xl font-bold tracking-tighter text-foreground sm:text-4xl">
                Send QR payment reminders by voice.
              </h2>
              <p className="max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
                Speak who to remind and how much to request. Katha Vaani prepares the WhatsApp
                reminder with a scan-and-pay UPI QR code.
              </p>
            </div>

            <ul className="space-y-2.5">
              {[
                "Request a partial payment or the full balance",
                "QR code fills automatically with the exact amount",
                "Send directly on WhatsApp or save the QR image",
              ].map((point) => (
                <li
                  key={point}
                  className="flex items-center gap-2.5 text-sm font-medium text-foreground"
                >
                  <CheckIcon className="size-4 shrink-0 text-primary" aria-hidden="true" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Right column: animated voice -> PaymentReminderDialog preview */}
          <div
            ref={stageRef}
            data-space-demo
            className="mx-auto w-full max-w-lg min-w-0 space-y-4 lg:col-span-6"
          >
            {/* Top controls */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                role="tablist"
                aria-label="Reminder amount type"
                className="inline-flex rounded-xl border border-border bg-muted/60 p-1"
              >
                {(["partial", "full"] as const).map((key) => {
                  const item = REMINDER_SCENARIOS[key];
                  const isActive = scenarioKey === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={(event) => {
                        if (event.detail > 0) {
                          event.currentTarget.blur();
                        }
                        handleSelectScenario(key);
                      }}
                      className={cn(
                        "min-h-10 rounded-lg px-3 text-xs font-semibold transition-colors sm:min-h-8",
                        isActive
                          ? "bg-card text-foreground shadow-xs"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {item.tabLabel}
                    </button>
                  );
                })}
              </div>

              <Button
                type="button"
                variant="outline"
                onClick={(event) => {
                  if (event.detail > 0) {
                    event.currentTarget.blur();
                  }
                  togglePaused();
                }}
                aria-label={isPaused ? "Play reminder demo (Space)" : "Pause reminder demo (Space)"}
                aria-keyshortcuts="Space"
                className="h-12 gap-1.5 rounded-xl px-3.5 text-xs font-medium sm:h-10"
              >
                {isPaused ? (
                  <>
                    <PlayIcon className="size-3.5" aria-hidden="true" />
                    <span>Play</span>
                  </>
                ) : (
                  <>
                    <PauseIcon className="size-3.5" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                )}
                <kbd className="hidden rounded border border-border bg-muted px-1.5 py-0.5 font-sans text-[10px] font-medium leading-none text-muted-foreground sm:inline-flex">
                  Space
                </kbd>
              </Button>
            </div>

            {/* Fixed-height stage with zero clipping */}
            <div className="relative flex h-[540px] flex-col justify-between rounded-2xl bg-muted/35 p-3.5 sm:h-[550px] sm:p-5">
              {/* Top strip (hidden when modal is open so modal fits comfortably) */}
              {step !== "modal" && (
                <div className="flex h-6 shrink-0 items-center justify-between gap-2">
                  <span className="font-sans text-xs font-medium text-muted-foreground">
                    {scenario.tabLabel}
                  </span>
                  <span className="font-sans text-xs font-medium text-muted-foreground">
                    {step === "recording" && "Speak"}
                    {step === "analyzing" && "Preparing reminder"}
                    {step === "idle" && "Ready"}
                  </span>
                </div>
              )}

              {/* Center slot */}
              <div className="flex flex-1 items-center justify-center">
                {step === "idle" && (
                  <div className="space-y-2 text-center">
                    <p className="text-sm font-medium text-foreground">
                      Speak who to remind and the amount
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Works for partial dues or full balance
                    </p>
                  </div>
                )}

                {(step === "recording" || step === "analyzing") && (
                  <div className="w-full max-w-md space-y-3 text-center">
                    <div className="flex h-6 items-center justify-center">
                      {step === "recording" && (
                        <div className="inline-flex items-center gap-2 rounded-full bg-destructive/10 px-3 py-1 text-xs font-medium text-destructive">
                          <span
                            className="size-2 animate-pulse rounded-full bg-destructive"
                            aria-hidden="true"
                          />
                          <span>Listening</span>
                        </div>
                      )}
                    </div>
                    <p className="rounded-2xl border border-border bg-card px-4 py-3.5 font-sans text-base font-medium text-foreground shadow-xs">
                      &ldquo;
                      {spokenWords
                        .slice(0, step === "analyzing" ? spokenWords.length : visibleWordCount)
                        .join(" ")}
                      &rdquo;
                    </p>
                  </div>
                )}

                {/* Modal matching PaymentReminderDialog */}
                {step === "modal" && (
                  <div
                    aria-label="Payment reminder preview"
                    className="w-full max-w-sm rounded-2xl border border-border bg-card text-card-foreground shadow-lg"
                  >
                    {/* Header */}
                    <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                          <BellRingIcon className="size-4" aria-hidden="true" />
                        </div>
                        <p className="font-sans text-sm font-bold tracking-tight text-foreground">
                          Payment reminder
                        </p>
                      </div>
                      <span
                        aria-hidden="true"
                        className="flex size-7 items-center justify-center rounded-lg text-muted-foreground"
                      >
                        <XIcon className="size-4" />
                      </span>
                    </div>

                    <div className="space-y-2.5 p-3.5">
                      {/* Customer & balance row */}
                      <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background px-3 py-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <img
                            src={scenario.avatarSrc}
                            alt={scenario.customerName}
                            className="block aspect-square size-9 shrink-0 rounded-full border border-border object-cover"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-sans text-xs font-semibold text-foreground">
                              {scenario.customerName}
                            </p>
                            <p className="truncate font-sans text-[11px] text-muted-foreground">
                              {scenario.customerPhone}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 font-sans text-sm font-bold tabular-nums text-primary">
                          {formatINR(scenario.totalBalance)}
                        </span>
                      </div>

                      {/* Editable QR amount input matching PaymentReminderDialog */}
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-1">
                          <label
                            htmlFor={amountInputId}
                            className="font-sans text-xs font-medium text-foreground"
                          >
                            Amount in QR
                          </label>
                          <span className="font-sans text-[11px] text-muted-foreground">
                            Leave blank for any amount
                          </span>
                        </div>
                        <div className="relative">
                          <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 font-sans text-xs font-bold text-muted-foreground">
                            ₹
                          </span>
                          <Input
                            id={amountInputId}
                            type="text"
                            inputMode="decimal"
                            value={qrAmountInput}
                            placeholder="Any amount"
                            onFocus={() => setIsPaused(true)}
                            onChange={(e) => {
                              const val = e.target.value;
                              setQrAmounts((prev) => ({
                                ...prev,
                                [scenarioKey]: val,
                              }));
                            }}
                            className="h-9 pr-3 pl-7 font-sans text-sm font-bold tabular-nums"
                          />
                        </div>
                      </div>

                      {/* QR card */}
                      <div className="flex flex-col items-center rounded-xl border border-border bg-background p-3 text-center">
                        <p className="mb-1.5 font-sans text-xs font-bold text-foreground">
                          {scenario.shopName}
                        </p>
                        <div className="overflow-hidden rounded-xl border border-border bg-white p-1.5 shadow-2xs">
                          {qrDataUrl ? (
                            <img
                              src={qrDataUrl}
                              alt={
                                requestedAmount !== null
                                  ? `UPI QR code for ${formatINR(requestedAmount)}`
                                  : `Open-amount UPI QR code for ${scenario.customerName}`
                              }
                              className="size-22 object-contain"
                            />
                          ) : (
                            <div className="flex size-22 items-center justify-center">
                              <QrCodeIcon
                                className="size-7 text-muted-foreground"
                                aria-hidden="true"
                              />
                            </div>
                          )}
                        </div>
                        <p className="mt-1.5 font-sans text-[11px] font-medium text-muted-foreground">
                          {requestedAmount !== null
                            ? `QR amount ${formatINR(requestedAmount)}`
                            : "Any amount · Customer enters amount on scan"}
                        </p>
                        <div className="mt-2 flex items-center gap-2">
                          <span className="inline-flex h-7 items-center gap-1 rounded-lg border border-border bg-card px-2.5 font-sans text-[11px] font-medium text-foreground">
                            <CopyIcon className="size-3" aria-hidden="true" />
                            <span>Copy QR</span>
                          </span>
                          <span className="inline-flex h-7 items-center gap-1 rounded-lg border border-border bg-card px-2.5 font-sans text-[11px] font-medium text-foreground">
                            <DownloadIcon className="size-3" aria-hidden="true" />
                            <span>Save PNG</span>
                          </span>
                        </div>
                      </div>

                      {/* Send on WhatsApp button */}
                      <span className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-3.5 font-sans text-xs font-semibold text-primary-foreground">
                        <SendIcon className="size-3.5" aria-hidden="true" />
                        <span>Send on WhatsApp</span>
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom-right floating voice button replica (hidden when modal is open) */}
              {step !== "modal" && (
                <div className="flex h-12 shrink-0 items-end justify-end">
                  {step === "recording" ? (
                    <div className="flex max-w-full items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="flex size-12 shrink-0 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-lg"
                      >
                        <XIcon className="size-4" />
                      </span>
                      <div className="flex h-12 min-w-0 items-center gap-2 rounded-full border border-border bg-card pr-1.5 pl-3 text-card-foreground shadow-lg sm:gap-2.5">
                        <span
                          className="size-2 animate-pulse rounded-full bg-destructive"
                          aria-hidden="true"
                        />
                        <span className="font-sans text-xs font-semibold tabular-nums text-destructive">
                          {formatTimer(recordingSeconds)}
                        </span>
                        <div className="flex items-center gap-0.5" aria-hidden="true">
                          {LIVE_BARS.map((weight, idx) => {
                            const pulse =
                              0.35 + ((Math.sin(tick * 0.9 + idx * 1.1) + 1) / 2) * 0.65;
                            const barHeight = Math.max(4, Math.round(pulse * weight * 18));
                            return (
                              <span
                                key={idx}
                                style={{ height: `${barHeight}px` }}
                                className="w-1 rounded-full bg-destructive transition-[height] duration-100"
                              />
                            );
                          })}
                        </div>
                        <span className="inline-flex h-9 items-center gap-1 rounded-full bg-destructive px-3 text-xs font-semibold text-destructive-foreground">
                          <SquareIcon className="size-3 fill-current" aria-hidden="true" />
                          <span>Stop</span>
                        </span>
                      </div>
                    </div>
                  ) : step === "analyzing" ? (
                    <div className="flex h-12 items-center gap-2 rounded-full border border-border bg-card px-4 text-card-foreground shadow-lg">
                      <Loader2Icon
                        className="size-4 animate-spin text-primary"
                        aria-hidden="true"
                      />
                      <span className="text-xs font-semibold">Analyzing</span>
                    </div>
                  ) : (
                    <div
                      aria-hidden="true"
                      className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg"
                    >
                      <MicIcon className="size-5" />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
