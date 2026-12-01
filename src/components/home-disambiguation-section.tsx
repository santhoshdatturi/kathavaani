import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  CheckIcon,
  GitForkIcon,
  Loader2Icon,
  MicIcon,
  PauseIcon,
  PhoneIcon,
  PlayIcon,
  ReceiptTextIcon,
  SquareIcon,
  TruckIcon,
  UsersIcon,
  XIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSpacebarToggle } from "@/hooks/use-spacebar-toggle";
import { formatINR } from "@/lib/format";
import { cn } from "@/lib/utils";

type DisambigTab = "search" | "batch";
type DisambigStep = "idle" | "recording" | "analyzing" | "conflict" | "resolved" | "saved";

const LIVE_BARS = [0.45, 0.85, 0.65, 1.0, 0.7, 0.9, 0.5] as const;
const NOTE_WAVE_BARS = [0.35, 0.7, 0.5, 0.9, 0.65, 0.85, 0.45, 0.75, 0.55, 0.8, 0.4] as const;

const SPOKEN_PHRASES: Record<DisambigTab, string> = {
  search: "Open Lakshmi supplier",
  batch: "Ramesh took groceries for 500 and Anita paid 400",
};

const STEP_DURATIONS_MS: Record<DisambigStep, number> = {
  idle: 700,
  recording: 2800,
  analyzing: 850,
  conflict: 2600,
  resolved: 1800,
  saved: 2600,
};

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function HomeDisambiguationSection() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<DisambigTab>("search");
  const [step, setStep] = useState<DisambigStep>("recording");
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [visibleWordCount, setVisibleWordCount] = useState(1);
  const [tick, setTick] = useState(0);
  const [isPaused, setIsPaused] = useState(() => {
    if (typeof window === "undefined") {
      return false;
    }
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  const spokenPhrase = SPOKEN_PHRASES[tab];
  const spokenWords = spokenPhrase.split(" ");

  const togglePaused = useCallback(() => {
    setIsPaused((prev) => !prev);
  }, []);

  useSpacebarToggle(stageRef, togglePaused);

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
        setStep("conflict");
      } else if (step === "conflict") {
        setStep("resolved");
      } else if (step === "resolved" && tab === "batch") {
        setStep("saved");
      } else {
        setTab((prev) => (prev === "search" ? "batch" : "search"));
        setRecordingSeconds(0);
        setVisibleWordCount(1);
        setStep("idle");
      }
    }, STEP_DURATIONS_MS[step]);

    return () => window.clearTimeout(timeout);
  }, [step, isPaused, tab, spokenWords.length]);

  useEffect(() => {
    if (step !== "recording" || isPaused) {
      return;
    }

    const secInterval = window.setInterval(() => {
      setRecordingSeconds((prev) => (prev < 3 ? prev + 1 : 3));
    }, 900);

    const wordStepMs = Math.max(200, Math.floor(2200 / Math.max(1, spokenWords.length)));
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

  function handleSelectTab(nextTab: DisambigTab) {
    setTab(nextTab);
    setRecordingSeconds(0);
    setVisibleWordCount(1);
    setStep(isPaused ? "conflict" : "recording");
  }

  return (
    <section className="border-t border-border/70 py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left column */}
          <div className="order-2 min-w-0 space-y-4 lg:order-2 lg:col-span-5">
            <p className="inline-flex items-center gap-2 font-sans text-xs font-semibold uppercase tracking-widest text-primary">
              <GitForkIcon className="size-3.5" aria-hidden="true" />
              <span>Pick the right match</span>
            </p>
            <h2 className="font-sans text-2xl font-bold tracking-tighter text-foreground sm:text-4xl">
              When names overlap, you choose the right one.
            </h2>
            <p className="max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
              Whether you are opening an account, adding credit, or recording a payment, you pick
              the exact customer or supplier whenever multiple matches appear.
            </p>
          </div>

          {/* Right/Left stage */}
          <div
            ref={stageRef}
            data-space-demo
            className="order-1 min-w-0 space-y-4 lg:order-1 lg:col-span-7"
          >
            {/* Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                role="tablist"
                aria-label="Disambiguation scenario"
                className="inline-flex rounded-xl border border-border bg-muted/60 p-1"
              >
                {(
                  [
                    { key: "search", label: "Open supplier" },
                    { key: "batch", label: "Batch conflict" },
                  ] as const
                ).map((item) => {
                  const isActive = tab === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={(event) => {
                        if (event.detail > 0) {
                          event.currentTarget.blur();
                        }
                        handleSelectTab(item.key);
                      }}
                      className={cn(
                        "min-h-10 rounded-lg px-3 text-xs font-semibold transition-colors sm:min-h-8",
                        isActive
                          ? "bg-card text-foreground shadow-xs"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {item.label}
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
                aria-label={
                  isPaused ? "Play name match demo (Space)" : "Pause name match demo (Space)"
                }
                aria-keyshortcuts="Space"
                className="h-10 gap-1.5 rounded-xl px-3 text-xs font-medium sm:h-8"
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

            {/* Fixed-height stage */}
            <div className="relative flex h-[550px] flex-col justify-between overflow-hidden rounded-2xl bg-muted/35 p-4 sm:h-[560px] sm:p-5">
              <div className="flex h-6 shrink-0 items-center justify-between gap-2">
                <span className="font-sans text-xs font-medium text-muted-foreground">
                  {tab === "search" ? "Open supplier by voice" : "Multiple entries with name match"}
                </span>
                <span className="font-sans text-xs font-medium text-muted-foreground">
                  {step === "recording" && "Speak"}
                  {step === "analyzing" && "Matching names"}
                  {step === "conflict" && "Pick match"}
                  {step === "resolved" && (tab === "search" ? "Opened" : "Saving entries")}
                  {step === "saved" && "Balances updated"}
                  {step === "idle" && "Ready"}
                </span>
              </div>

              <div
                className={cn(
                  "flex flex-1 justify-center overflow-hidden py-2",
                  (tab === "search" && step === "resolved") || (tab === "batch" && step === "saved")
                    ? "items-start pt-2"
                    : "items-center",
                )}
              >
                {step === "idle" && (
                  <div className="space-y-2 text-center">
                    <p className="text-sm font-medium text-foreground">
                      Speak a name shared by multiple accounts
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Works when opening a party or logging multiple entries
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

                {/* Tab 1: Open supplier disambiguation matching CustomerDisambiguationDialog */}
                {tab === "search" && step === "conflict" && (
                  <div
                    aria-label="Open supplier matches"
                    className="w-full max-w-sm rounded-2xl border border-border bg-card text-card-foreground shadow-lg"
                  >
                    <div className="flex items-center justify-between border-b border-border px-4 py-3">
                      <div className="min-w-0">
                        <p className="font-sans text-base font-bold tracking-tight text-foreground">
                          Open supplier
                        </p>
                        <p className="truncate font-sans text-xs text-muted-foreground">
                          Multiple matches for Lakshmi · tap to open
                        </p>
                      </div>
                      <span
                        aria-hidden="true"
                        className="flex size-8 items-center justify-center rounded-lg text-muted-foreground"
                      >
                        <XIcon className="size-4" />
                      </span>
                    </div>

                    <div className="space-y-2 p-4">
                      <div className="flex min-h-16 items-center justify-between gap-3 rounded-xl border border-primary bg-accent/60 p-3.5">
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <img
                            src="/demo/demo-supplier-2.jpg"
                            alt="Sri Lakshmi Mills"
                            className="block aspect-square size-11 shrink-0 rounded-full border border-border object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <p className="truncate font-sans text-sm font-semibold text-foreground">
                                Sri Lakshmi Mills
                              </p>
                              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-muted/60 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                                <TruckIcon className="size-2.5" aria-hidden="true" />
                                <span>Supplier</span>
                              </span>
                            </div>
                            <p className="truncate font-sans text-xs text-muted-foreground">
                              Lakshmi Mills
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <ArrowUpRightIcon
                            className="size-4 text-destructive"
                            aria-hidden="true"
                          />
                          <span className="font-sans text-sm font-bold tabular-nums text-destructive">
                            {formatINR(4200)}
                          </span>
                        </div>
                      </div>

                      <div className="flex min-h-16 items-center justify-between gap-3 rounded-xl border border-border bg-background p-3.5">
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <img
                            src="/demo/demo-supplier-3.jpg"
                            alt="Lakshmi Oil & Grains"
                            className="block aspect-square size-11 shrink-0 rounded-full border border-border object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <p className="truncate font-sans text-sm font-semibold text-foreground">
                                Lakshmi Oil & Grains
                              </p>
                              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-muted/60 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                                <TruckIcon className="size-2.5" aria-hidden="true" />
                                <span>Supplier</span>
                              </span>
                            </div>
                            <p className="truncate font-sans text-xs text-muted-foreground">
                              +91 98492 77889
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <ArrowDownLeftIcon className="size-4 text-primary" aria-hidden="true" />
                          <span className="font-sans text-sm font-bold tabular-nums text-primary">
                            {formatINR(1200)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {tab === "search" && step === "resolved" && (
                  <div aria-label="Opened Sri Lakshmi Mills" className="w-full space-y-3">
                    <div className="rounded-2xl border border-border bg-card px-4 py-3.5 text-card-foreground shadow-xs">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="relative shrink-0">
                            <img
                              src="/demo/demo-supplier-2.jpg"
                              alt="Sri Lakshmi Mills"
                              className="block aspect-square size-12 shrink-0 rounded-full border border-border object-cover"
                            />
                            <span
                              aria-hidden="true"
                              className="absolute -right-0.5 -bottom-0.5 flex size-4.5 items-center justify-center rounded-full border-2 border-card bg-muted text-foreground"
                            >
                              <TruckIcon className="size-2.5" />
                            </span>
                          </div>
                          <div className="min-w-0 space-y-0.5">
                            <p className="truncate font-sans text-base font-bold tracking-tight text-foreground">
                              Sri Lakshmi Mills
                            </p>
                            <p className="inline-flex items-center gap-1 font-sans text-xs text-muted-foreground">
                              <PhoneIcon className="size-3 shrink-0" aria-hidden="true" />
                              <span>+91 98491 44556</span>
                            </p>
                          </div>
                        </div>

                        <div className="shrink-0 text-right">
                          <p className="font-sans text-[11px] font-medium text-muted-foreground">
                            To pay
                          </p>
                          <div className="mt-0.5 flex items-center justify-end gap-1">
                            <ArrowUpRightIcon
                              className="size-4 text-destructive"
                              aria-hidden="true"
                            />
                            <p className="font-sans text-lg font-bold tracking-tight tabular-nums text-foreground">
                              {formatINR(4200)}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-1.5 border-t border-border pt-2.5">
                        {["Lakshmi", "Lakshmi Mills"].map((alias) => (
                          <span
                            key={alias}
                            className="inline-flex items-center rounded-full border border-border bg-background px-2.5 py-0.5 font-sans text-xs font-medium text-foreground"
                          >
                            {alias}
                          </span>
                        ))}
                      </div>

                      <div className="mt-3 flex items-center gap-2 border-t border-border pt-3">
                        <span className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-border bg-background px-3 font-sans text-xs font-semibold text-foreground">
                          <ArrowUpRightIcon
                            className="size-3.5 text-destructive"
                            aria-hidden="true"
                          />
                          <span>Add credit owed</span>
                        </span>
                        <span className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-3 font-sans text-xs font-semibold text-primary-foreground">
                          <ArrowDownLeftIcon className="size-3.5" aria-hidden="true" />
                          <span>Record payment</span>
                        </span>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-border bg-card px-4 pt-3 pb-1 text-card-foreground shadow-xs">
                      <div className="flex items-center gap-2 border-b border-border pb-2.5">
                        <ReceiptTextIcon
                          className="size-4 text-muted-foreground"
                          aria-hidden="true"
                        />
                        <span className="font-sans text-sm font-bold text-foreground">
                          Transactions
                        </span>
                      </div>

                      <div className="divide-y divide-border">
                        <div className="flex items-start justify-between gap-3 py-3">
                          <div className="flex min-w-0 items-start gap-2.5">
                            <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                              <ArrowDownLeftIcon className="size-3.5" aria-hidden="true" />
                            </span>
                            <div className="min-w-0">
                              <p className="font-sans text-xs font-semibold text-foreground">
                                Payment made
                              </p>
                              <p className="font-sans text-[11px] text-muted-foreground">
                                30 Nov, 4:10 pm
                              </p>
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="font-sans text-xs font-bold tabular-nums text-primary">
                              {formatINR(1500)}
                            </p>
                            <p className="font-sans text-[11px] tabular-nums text-muted-foreground">
                              Bal {formatINR(4200)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start justify-between gap-3 py-2.5">
                          <div className="flex min-w-0 items-start gap-2.5">
                            <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                              <ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
                            </span>
                            <div className="min-w-0">
                              <p className="font-sans text-xs font-semibold text-foreground">
                                Credit owed
                              </p>
                              <p className="font-sans text-[11px] text-muted-foreground">
                                28 Nov, 2:15 pm
                              </p>
                              <p className="truncate font-sans text-[11px] text-muted-foreground">
                                Rice 25kg &amp; dal sacks
                              </p>
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="font-sans text-xs font-bold tabular-nums text-destructive">
                              {formatINR(5700)}
                            </p>
                            <p className="font-sans text-[11px] tabular-nums text-muted-foreground">
                              Bal {formatINR(5700)}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Tab 2: Batch entries with one name conflict */}
                {tab === "batch" && (step === "conflict" || step === "resolved") && (
                  <div
                    aria-label="Customer transactions conflict preview"
                    className="w-full max-w-md rounded-2xl border border-border bg-card text-card-foreground shadow-lg"
                  >
                    <div className="flex items-center justify-between border-b border-border px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground">
                          <UsersIcon className="size-4" aria-hidden="true" />
                        </div>
                        <div>
                          <p className="font-sans text-sm font-bold tracking-tight text-foreground">
                            Customer transactions
                          </p>
                          <p className="font-sans text-[11px] text-muted-foreground">
                            2 entries detected
                          </p>
                        </div>
                      </div>
                      <span
                        aria-hidden="true"
                        className="flex size-7 items-center justify-center rounded-lg text-muted-foreground"
                      >
                        <XIcon className="size-4" />
                      </span>
                    </div>

                    <div className="space-y-2.5 p-3.5">
                      {/* Row 1: Conflict -> Resolved */}
                      <div
                        className={cn(
                          "rounded-xl border p-3 transition-colors",
                          step === "conflict"
                            ? "border-warning/50 bg-warning/5"
                            : "border-border bg-background",
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2.5">
                            {step === "conflict" ? (
                              <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-warning/15 text-warning">
                                <UsersIcon className="size-4" aria-hidden="true" />
                              </div>
                            ) : (
                              <img
                                src="/demo/demo-customer.jpg"
                                alt="Ramesh Kumar"
                                className="block aspect-square size-9 shrink-0 rounded-full border border-border object-cover"
                              />
                            )}
                            <div className="min-w-0">
                              <p className="truncate font-sans text-xs font-semibold text-foreground">
                                {step === "conflict" ? "Ramesh" : "Ramesh Kumar"}
                              </p>
                              <p
                                className={cn(
                                  "font-sans text-[11px]",
                                  step === "conflict"
                                    ? "font-medium text-warning"
                                    : "text-muted-foreground",
                                )}
                              >
                                {step === "conflict" ? "Select customer below" : "Bal ₹1,200"}
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <span
                              className="flex size-7 items-center justify-center rounded-full bg-destructive/15 text-destructive"
                              aria-hidden="true"
                            >
                              <ArrowUpRightIcon className="size-3.5" />
                            </span>
                            <span className="inline-flex h-8 w-16 items-center justify-end rounded-lg border border-input bg-card px-2 font-sans text-xs font-bold tabular-nums text-foreground">
                              ₹500
                            </span>
                          </div>
                        </div>

                        {step === "conflict" && (
                          <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-border/70 pt-2.5">
                            <span className="inline-flex items-center gap-1.5 rounded-xl border border-primary bg-primary/10 px-2.5 py-1 font-sans text-xs font-medium text-primary">
                              <img
                                src="/demo/demo-customer.jpg"
                                alt="Ramesh Kumar"
                                className="size-5 rounded-full object-cover"
                              />
                              <span>Ramesh Kumar</span>
                            </span>
                            <span className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-2.5 py-1 font-sans text-xs font-medium text-foreground">
                              <img
                                src="/demo/demo-customer-3.jpg"
                                alt="Ramesh Babu"
                                className="size-5 rounded-full object-cover"
                              />
                              <span>Ramesh Babu</span>
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Row 2: Already matched */}
                      <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background px-3 py-2.5">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <img
                            src="/demo/demo-customer-2.jpg"
                            alt="Anita Devi"
                            className="block aspect-square size-9 shrink-0 rounded-full border border-border object-cover"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-sans text-xs font-semibold text-foreground">
                              Anita Devi
                            </p>
                            <p className="font-sans text-[11px] text-muted-foreground">
                              Bal ₹3,450
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span
                            className="flex size-7 items-center justify-center rounded-full bg-primary/15 text-primary"
                            aria-hidden="true"
                          >
                            <ArrowDownLeftIcon className="size-3.5" />
                          </span>
                          <span className="inline-flex h-8 w-16 items-center justify-end rounded-lg border border-input bg-card px-2 font-sans text-xs font-bold tabular-nums text-foreground">
                            ₹400
                          </span>
                        </div>
                      </div>

                      {/* Voice proof & actions footer matching BatchVoiceReviewDialog */}
                      <div className="space-y-2.5 border-t border-border pt-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex w-40 items-center gap-2 rounded-full border border-border bg-muted/50 px-2 py-1">
                            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                              <PlayIcon
                                className="ml-0.5 size-2.5 fill-current"
                                aria-hidden="true"
                              />
                            </span>
                            <div
                              className="flex min-w-0 flex-1 items-center gap-[2px]"
                              aria-hidden="true"
                            >
                              {NOTE_WAVE_BARS.map((weight, idx) => (
                                <span
                                  key={idx}
                                  style={{ height: `${Math.round(weight * 12)}px` }}
                                  className="w-0.5 flex-1 rounded-full bg-muted-foreground/35"
                                />
                              ))}
                            </div>
                            <span className="shrink-0 font-sans text-[11px] tabular-nums text-muted-foreground">
                              0:03
                            </span>
                          </div>

                          <span className="inline-flex items-center gap-1 rounded-full border border-primary/40 bg-primary/10 px-2.5 py-1 font-sans text-[11px] font-medium text-primary">
                            <CheckIcon className="size-3" aria-hidden="true" />
                            <span>Attach voice proof</span>
                          </span>
                        </div>

                        <div className="flex justify-end gap-2">
                          <span className="inline-flex h-9 items-center rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground">
                            Cancel
                          </span>
                          <span
                            className={cn(
                              "inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-semibold text-primary-foreground",
                              step === "conflict" && "opacity-50",
                              step === "resolved" && "scale-95 opacity-90",
                            )}
                          >
                            {step === "resolved" ? (
                              <>
                                <Loader2Icon className="size-3.5 animate-spin" aria-hidden="true" />
                                <span>Saving</span>
                              </>
                            ) : (
                              <>
                                <CheckIcon className="size-3.5" aria-hidden="true" />
                                <span>Save 2 entries</span>
                              </>
                            )}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Saved /customers result after resolving conflict */}
                {tab === "batch" && step === "saved" && (
                  <div
                    aria-label="Updated customers after conflict resolution"
                    className="w-full space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-3.5 py-3 text-card-foreground shadow-xs">
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <img
                          src="/demo/demo-customer.jpg"
                          alt="Ramesh Kumar"
                          className="block aspect-square size-11 shrink-0 rounded-full border border-border object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-sans text-sm font-semibold text-foreground">
                            Ramesh Kumar
                          </p>
                          <p className="truncate font-sans text-xs text-muted-foreground">
                            +91 98480 12345
                          </p>
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <ArrowDownLeftIcon className="size-3.5 text-primary" aria-hidden="true" />
                          <p className="font-sans text-sm font-bold tabular-nums text-foreground">
                            {formatINR(1700)}
                          </p>
                        </div>
                        <p className="font-sans text-[11px] font-semibold tabular-nums text-destructive">
                          +{formatINR(500)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-3.5 py-3 text-card-foreground shadow-xs">
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <img
                          src="/demo/demo-customer-2.jpg"
                          alt="Anita Devi"
                          className="block aspect-square size-11 shrink-0 rounded-full border border-border object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-sans text-sm font-semibold text-foreground">
                            Anita Devi
                          </p>
                          <p className="truncate font-sans text-xs text-muted-foreground">Anita</p>
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <ArrowDownLeftIcon className="size-3.5 text-primary" aria-hidden="true" />
                          <p className="font-sans text-sm font-bold tabular-nums text-foreground">
                            {formatINR(3050)}
                          </p>
                        </div>
                        <p className="font-sans text-[11px] font-semibold tabular-nums text-primary">
                          -{formatINR(400)}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom-right floating voice button replica */}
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
                          const pulse = 0.35 + ((Math.sin(tick * 0.9 + idx * 1.1) + 1) / 2) * 0.65;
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
                    <Loader2Icon className="size-4 animate-spin text-primary" aria-hidden="true" />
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
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
