import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  CheckIcon,
  LayersIcon,
  Loader2Icon,
  MicIcon,
  PauseIcon,
  PlayIcon,
  SquareIcon,
  UsersIcon,
  XIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSpacebarToggle } from "@/hooks/use-spacebar-toggle";
import { formatINR } from "@/lib/format";
import { cn } from "@/lib/utils";

type BatchDemoStep = "idle" | "recording" | "analyzing" | "modal" | "saving" | "saved";

interface BatchEntrySample {
  id: string;
  name: string;
  subtitle: string;
  avatarSrc: string;
  isCredit: boolean;
  amount: number;
  previousBalance: number;
  updatedBalance: number;
}

const SPOKEN_BATCH_PHRASE =
  "Ramesh took groceries for 500, Anita paid 400, and Kiran took sugar and tea for 250";
const SPOKEN_BATCH_WORDS = SPOKEN_BATCH_PHRASE.split(" ");
const NOTE_WAVE_BARS = [0.35, 0.7, 0.5, 0.9, 0.65, 0.85, 0.45, 0.75, 0.55, 0.8, 0.4] as const;

const BATCH_ENTRIES: ReadonlyArray<BatchEntrySample> = [
  {
    id: "batch-1",
    name: "Ramesh Kumar",
    subtitle: "+91 98480 12345",
    avatarSrc: "/demo/demo-customer.jpg",
    isCredit: true,
    amount: 500,
    previousBalance: 1200,
    updatedBalance: 1700,
  },
  {
    id: "batch-2",
    name: "Anita Devi",
    subtitle: "Anita",
    avatarSrc: "/demo/demo-customer-2.jpg",
    isCredit: false,
    amount: 400,
    previousBalance: 3450,
    updatedBalance: 3050,
  },
  {
    id: "batch-3",
    name: "Kiran Reddy",
    subtitle: "Kiran Kirana",
    avatarSrc: "/demo/demo-customer-4.jpg",
    isCredit: true,
    amount: 250,
    previousBalance: 700,
    updatedBalance: 950,
  },
];

const LIVE_BARS = [0.45, 0.85, 0.65, 1.0, 0.7, 0.9, 0.5] as const;

const STEP_DURATIONS_MS: Record<BatchDemoStep, number> = {
  idle: 700,
  recording: 3400,
  analyzing: 900,
  modal: 2400,
  saving: 700,
  saved: 2800,
};

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function HomeBatchVoiceSection() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState<BatchDemoStep>("recording");
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [visibleWordCount, setVisibleWordCount] = useState(1);
  const [tick, setTick] = useState(0);
  const [isPaused, setIsPaused] = useState(() => {
    if (typeof window === "undefined") {
      return false;
    }
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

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
        setVisibleWordCount(SPOKEN_BATCH_WORDS.length);
        setStep("analyzing");
      } else if (step === "analyzing") {
        setStep("modal");
      } else if (step === "modal") {
        setStep("saving");
      } else if (step === "saving") {
        setStep("saved");
      } else {
        setRecordingSeconds(0);
        setVisibleWordCount(1);
        setStep("idle");
      }
    }, STEP_DURATIONS_MS[step]);

    return () => window.clearTimeout(timeout);
  }, [step, isPaused]);

  useEffect(() => {
    if (step !== "recording" || isPaused) {
      return;
    }

    const secInterval = window.setInterval(() => {
      setRecordingSeconds((prev) => (prev < 3 ? prev + 1 : 3));
    }, 950);

    const wordStepMs = Math.max(200, Math.floor(2700 / SPOKEN_BATCH_WORDS.length));
    const wordInterval = window.setInterval(() => {
      setVisibleWordCount((prev) => (prev < SPOKEN_BATCH_WORDS.length ? prev + 1 : prev));
    }, wordStepMs);

    const waveInterval = window.setInterval(() => {
      setTick((prev) => prev + 1);
    }, 140);

    return () => {
      window.clearInterval(secInterval);
      window.clearInterval(wordInterval);
      window.clearInterval(waveInterval);
    };
  }, [step, isPaused]);

  const isModalVisible = step === "modal" || step === "saving";
  const isSaving = step === "saving";

  return (
    <section className="border-t border-border/70 py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left column */}
          <div className="min-w-0 space-y-5 lg:col-span-5">
            <div className="space-y-2.5">
              <p className="inline-flex items-center gap-2 font-sans text-xs font-semibold uppercase tracking-widest text-primary">
                <LayersIcon className="size-3.5" aria-hidden="true" />
                <span>Batch voice entry</span>
              </p>
              <h2 className="font-sans text-2xl font-bold tracking-tighter text-foreground sm:text-4xl">
                Log multiple customers in one breath.
              </h2>
              <p className="max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
                Speak two or more customer entries together. Katha Vaani splits them cleanly so you
                can glance and save all of them in one tap.
              </p>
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
              aria-label={isPaused ? "Play batch demo (Space)" : "Pause batch demo (Space)"}
              aria-keyshortcuts="Space"
              className="h-10 gap-1.5 rounded-xl px-4 text-xs font-semibold sm:h-9"
            >
              {isPaused ? (
                <>
                  <PlayIcon className="size-3.5" aria-hidden="true" />
                  <span>Play demo</span>
                </>
              ) : (
                <>
                  <PauseIcon className="size-3.5" aria-hidden="true" />
                  <span>Pause demo</span>
                </>
              )}
              <kbd className="hidden rounded border border-border bg-muted px-1.5 py-0.5 font-sans text-[10px] font-medium leading-none text-muted-foreground sm:inline-flex">
                Space
              </kbd>
            </Button>
          </div>

          {/* Right column: steady fixed-height batch animation */}
          <div ref={stageRef} data-space-demo className="min-w-0 lg:col-span-7">
            <div className="relative flex h-[510px] flex-col justify-between overflow-hidden rounded-2xl bg-muted/35 p-4 sm:h-[520px] sm:p-5">
              {/* Top strip */}
              <div className="flex h-6 shrink-0 items-center justify-between gap-2">
                <span className="font-sans text-xs font-medium text-muted-foreground">
                  {step === "saved" ? "Customers" : "3 entries in 1 voice note"}
                </span>
                <span className="font-sans text-xs font-medium text-muted-foreground">
                  {step === "recording" && "Speak"}
                  {step === "analyzing" && "Splitting entries"}
                  {(step === "modal" || step === "saving") && "Review & save"}
                  {step === "saved" && "Balances updated"}
                  {step === "idle" && "Ready"}
                </span>
              </div>

              {/* Center slot */}
              <div
                className={cn(
                  "flex flex-1 justify-center overflow-hidden py-2",
                  step === "saved" ? "items-start pt-2" : "items-center",
                )}
              >
                {step === "idle" && (
                  <div className="space-y-2 text-center">
                    <p className="text-sm font-medium text-foreground">
                      Speak multiple customer updates together
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Credits and payments can be mixed in one recording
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
                      {SPOKEN_BATCH_WORDS.slice(
                        0,
                        step === "analyzing" ? SPOKEN_BATCH_WORDS.length : visibleWordCount,
                      ).join(" ")}
                      &rdquo;
                    </p>
                  </div>
                )}

                {isModalVisible && (
                  <div
                    aria-label="Review 3 entries preview"
                    className="w-full max-w-md rounded-2xl border border-border bg-card text-card-foreground shadow-lg"
                  >
                    {/* Header matching BatchVoiceReviewDialog */}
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
                            3 entries detected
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

                    {/* Rows matching BatchVoiceReviewDialog */}
                    <div className="space-y-2 p-3.5">
                      {BATCH_ENTRIES.map((entry) => (
                        <div
                          key={entry.id}
                          className="flex items-center justify-between gap-2.5 rounded-xl border border-border bg-background px-3 py-2"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-2.5">
                            <img
                              src={entry.avatarSrc}
                              alt={entry.name}
                              className="block aspect-square size-9 shrink-0 rounded-full border border-border object-cover"
                            />
                            <div className="min-w-0">
                              <p className="truncate font-sans text-xs font-semibold text-foreground">
                                {entry.name}
                              </p>
                              <p className="truncate font-sans text-[11px] text-muted-foreground">
                                Bal{" "}
                                <span className="font-semibold text-foreground tabular-nums">
                                  {formatINR(entry.previousBalance)}
                                </span>
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <span
                              className={cn(
                                "flex size-7 items-center justify-center rounded-full",
                                entry.isCredit
                                  ? "bg-destructive/15 text-destructive"
                                  : "bg-primary/15 text-primary",
                              )}
                              aria-hidden="true"
                            >
                              {entry.isCredit ? (
                                <ArrowUpRightIcon className="size-3.5" />
                              ) : (
                                <ArrowDownLeftIcon className="size-3.5" />
                              )}
                            </span>
                            <span className="inline-flex h-8 w-16 items-center justify-end rounded-lg border border-input bg-card px-2 font-sans text-xs font-bold tabular-nums text-foreground">
                              ₹{entry.amount}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Voice proof & actions footer matching BatchVoiceReviewDialog */}
                    <div className="space-y-2.5 border-t border-border px-3.5 py-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex w-40 items-center gap-2 rounded-full border border-border bg-muted/50 px-2 py-1">
                          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                            <PlayIcon className="ml-0.5 size-2.5 fill-current" aria-hidden="true" />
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
                            "inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-transform",
                            isSaving
                              ? "scale-95 opacity-90"
                              : "ring-2 ring-primary/35 ring-offset-2 ring-offset-card",
                          )}
                        >
                          {isSaving ? (
                            <>
                              <Loader2Icon className="size-3.5 animate-spin" aria-hidden="true" />
                              <span>Saving</span>
                            </>
                          ) : (
                            <>
                              <CheckIcon className="size-3.5" aria-hidden="true" />
                              <span>Save 3 entries</span>
                            </>
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* /customers UI showing updated balances for each customer */}
                {step === "saved" && (
                  <div aria-label="Updated customers list" className="w-full space-y-2.5">
                    {BATCH_ENTRIES.map((entry) => (
                      <div
                        key={entry.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-3.5 py-2.5 text-card-foreground shadow-xs"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <img
                            src={entry.avatarSrc}
                            alt={entry.name}
                            className="block aspect-square size-11 shrink-0 rounded-full border border-border object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-sans text-sm font-semibold text-foreground">
                              {entry.name}
                            </p>
                            <p className="truncate font-sans text-xs text-muted-foreground">
                              {entry.subtitle}
                            </p>
                          </div>
                        </div>

                        <div className="shrink-0 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <ArrowDownLeftIcon
                              className="size-3.5 text-primary"
                              aria-hidden="true"
                            />
                            <p className="font-sans text-sm font-bold tabular-nums text-foreground">
                              {formatINR(entry.updatedBalance)}
                            </p>
                          </div>
                          <p
                            className={cn(
                              "font-sans text-[11px] font-semibold tabular-nums",
                              entry.isCredit ? "text-destructive" : "text-primary",
                            )}
                          >
                            {entry.isCredit ? "+" : "-"}
                            {formatINR(entry.amount)}
                          </p>
                        </div>
                      </div>
                    ))}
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
