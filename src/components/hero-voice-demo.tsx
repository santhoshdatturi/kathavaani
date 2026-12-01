import { useEffect, useState } from "react";
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  CheckIcon,
  Loader2Icon,
  MicIcon,
  PauseIcon,
  PhoneIcon,
  PlayIcon,
  SquareIcon,
  TruckIcon,
  UsersIcon,
  XIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatINR } from "@/lib/format";
import { cn } from "@/lib/utils";

type DemoScenarioKey = "customer" | "supplier";
type DemoStep = "idle" | "recording" | "analyzing" | "modal" | "saving" | "saved";

interface DemoTransactionItem {
  id: string;
  label: string;
  time: string;
  amount: number;
  balanceAfter: number;
  isDebit: boolean;
  isNew?: boolean;
}

interface DemoScenario {
  key: DemoScenarioKey;
  tabLabel: string;
  partyBadge: string;
  partyName: string;
  phone: string;
  avatarSrc: string;
  spokenPhrase: string;
  dialogTitle: string;
  amount: string;
  updatedBalance: number;
  balanceLabel: string;
  recentTransactions: ReadonlyArray<DemoTransactionItem>;
}

const DEMO_SCENARIOS: Record<DemoScenarioKey, DemoScenario> = {
  customer: {
    key: "customer",
    tabLabel: "Customer credit",
    partyBadge: "Customer",
    partyName: "Ramesh Kumar",
    phone: "+91 98480 12345",
    avatarSrc: "/demo-customer.jpg",
    spokenPhrase: "Ramesh took 500 on credit",
    dialogTitle: "Add credit",
    amount: "500",
    updatedBalance: 1700,
    balanceLabel: "Current balance",
    recentTransactions: [
      {
        id: "c-1",
        label: "Credit given",
        time: "Just now · Voice note",
        amount: 500,
        balanceAfter: 1700,
        isDebit: true,
        isNew: true,
      },
      {
        id: "c-2",
        label: "Payment received",
        time: "Yesterday · UPI",
        amount: 800,
        balanceAfter: 1200,
        isDebit: false,
      },
      {
        id: "c-3",
        label: "Credit given",
        time: "2 days ago · Grocery items",
        amount: 2000,
        balanceAfter: 2000,
        isDebit: true,
      },
    ],
  },
  supplier: {
    key: "supplier",
    tabLabel: "Supplier credit",
    partyBadge: "Supplier",
    partyName: "Balaji Traders",
    phone: "+91 98490 54321",
    avatarSrc: "/demo-supplier.jpg",
    spokenPhrase: "Took 2,400 stock on credit from Balaji Traders",
    dialogTitle: "Add credit owed",
    amount: "2,400",
    updatedBalance: 6400,
    balanceLabel: "Amount owed",
    recentTransactions: [
      {
        id: "s-1",
        label: "Credit owed",
        time: "Just now · Voice note",
        amount: 2400,
        balanceAfter: 6400,
        isDebit: true,
        isNew: true,
      },
      {
        id: "s-2",
        label: "Payment made",
        time: "Yesterday · Bank transfer",
        amount: 1500,
        balanceAfter: 4000,
        isDebit: false,
      },
      {
        id: "s-3",
        label: "Credit owed",
        time: "3 days ago · Rice & oil stock",
        amount: 5500,
        balanceAfter: 5500,
        isDebit: true,
      },
    ],
  },
};

const LIVE_BARS = [0.45, 0.85, 0.65, 1.0, 0.7, 0.9, 0.5] as const;
const NOTE_WAVE_BARS = [0.35, 0.7, 0.5, 0.9, 0.65, 0.85, 0.45, 0.75, 0.55, 0.8, 0.4] as const;

const STEP_DURATIONS_MS: Record<DemoStep, number> = {
  idle: 700,
  recording: 3000,
  analyzing: 850,
  modal: 2200,
  saving: 700,
  saved: 2600,
};

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function HeroVoiceDemo() {
  const [scenarioKey, setScenarioKey] = useState<DemoScenarioKey>("customer");
  const [step, setStep] = useState<DemoStep>("recording");
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [tick, setTick] = useState(0);
  const [isPaused, setIsPaused] = useState(() => {
    if (typeof window === "undefined") {
      return false;
    }
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  const scenario = DEMO_SCENARIOS[scenarioKey];
  const isSupplier = scenario.key === "supplier";

  // Advance through Speak -> Analyze -> Glance -> Auto-save -> Updated Party Balance
  useEffect(() => {
    if (isPaused) {
      return;
    }

    const timeout = window.setTimeout(() => {
      if (step === "idle") {
        setRecordingSeconds(0);
        setStep("recording");
      } else if (step === "recording") {
        setStep("analyzing");
      } else if (step === "analyzing") {
        setStep("modal");
      } else if (step === "modal") {
        setStep("saving");
      } else if (step === "saving") {
        setStep("saved");
      } else {
        setScenarioKey((prev) => (prev === "customer" ? "supplier" : "customer"));
        setRecordingSeconds(0);
        setStep("idle");
      }
    }, STEP_DURATIONS_MS[step]);

    return () => window.clearTimeout(timeout);
  }, [step, isPaused, scenarioKey]);

  // Animate the 0:00 -> 0:03 timer and waveform bars while recording
  useEffect(() => {
    if (step !== "recording" || isPaused) {
      return;
    }

    const secInterval = window.setInterval(() => {
      setRecordingSeconds((prev) => (prev < 3 ? prev + 1 : 3));
    }, 950);

    const waveInterval = window.setInterval(() => {
      setTick((prev) => prev + 1);
    }, 140);

    return () => {
      window.clearInterval(secInterval);
      window.clearInterval(waveInterval);
    };
  }, [step, isPaused]);

  function handleSelectScenario(nextKey: DemoScenarioKey) {
    setScenarioKey(nextKey);
    setRecordingSeconds(0);
    setStep(isPaused ? "saved" : "recording");
  }

  function handleTogglePause() {
    setIsPaused((prev) => !prev);
  }

  const isModalVisible = step === "modal" || step === "saving";
  const isSaving = step === "saving";
  const PartyIcon = isSupplier ? TruckIcon : UsersIcon;

  return (
    <div className="w-full space-y-4">
      {/* Top control bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Demo transaction type"
          className="inline-flex rounded-xl border border-border bg-muted/60 p-1"
        >
          {(["customer", "supplier"] as const).map((key) => {
            const item = DEMO_SCENARIOS[key];
            const isActive = scenarioKey === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectScenario(key)}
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
          onClick={handleTogglePause}
          aria-label={isPaused ? "Play demo" : "Pause demo"}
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
        </Button>
      </div>

      {/* Fixed-height stage so transitions never jitter */}
      <div className="relative flex h-[430px] flex-col justify-between overflow-hidden rounded-2xl bg-muted/35 p-4 sm:h-[440px] sm:p-5">
        {/* Fixed-height top context strip */}
        <div className="flex h-6 shrink-0 items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <PartyIcon className="size-3.5 text-primary" aria-hidden="true" />
            <span>{scenario.partyBadge}</span>
          </div>
          <span className="font-sans text-xs font-medium text-muted-foreground">
            {step === "recording" && "Speak"}
            {step === "analyzing" && "Reading voice"}
            {(step === "modal" || step === "saving") && "Glance & approve"}
            {step === "saved" && "Balance updated"}
            {step === "idle" && "Ready"}
          </span>
        </div>

        {/* Fixed-flex center slot; saved party view sits at top instead of middle */}
        <div
          className={cn(
            "flex flex-1 justify-center overflow-hidden py-2",
            step === "saved" ? "items-start pt-2" : "items-center",
          )}
        >
          {step === "idle" && (
            <div className="space-y-2 text-center">
              <p className="text-sm font-medium text-foreground">Tap the mic and speak naturally</p>
              <p className="text-xs text-muted-foreground">
                Works for both customer credit and supplier bills
              </p>
            </div>
          )}

          {step === "recording" && (
            <div className="w-full max-w-sm space-y-3 text-center">
              <div className="mx-auto inline-flex items-center gap-2 rounded-full bg-destructive/10 px-3 py-1 text-xs font-medium text-destructive">
                <span
                  className="size-2 animate-pulse rounded-full bg-destructive"
                  aria-hidden="true"
                />
                <span>Listening</span>
              </div>
              <p className="rounded-2xl border border-border bg-card px-4 py-3.5 text-base font-medium text-foreground shadow-xs">
                &ldquo;{scenario.spokenPhrase}&rdquo;
              </p>
            </div>
          )}

          {step === "analyzing" && (
            <div className="flex flex-col items-center gap-2.5 text-center">
              <div className="flex h-12 items-center gap-2.5 rounded-full border border-border bg-card px-5 text-card-foreground shadow-sm">
                <Loader2Icon className="size-4 animate-spin text-primary" aria-hidden="true" />
                <span className="text-sm font-semibold">Analyzing</span>
              </div>
              <p className="text-xs text-muted-foreground">Matching party, type, and amount</p>
            </div>
          )}

          {isModalVisible && (
            <div
              aria-label={`${scenario.dialogTitle} preview`}
              className="w-full max-w-sm rounded-2xl border border-border bg-card text-card-foreground shadow-lg"
            >
              {/* Modal header matching TransactionFormDialog */}
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="relative shrink-0">
                    <img
                      src={scenario.avatarSrc}
                      alt={scenario.partyName}
                      className="block aspect-square size-10 shrink-0 rounded-full border border-border object-cover"
                    />
                    <span
                      className="absolute -right-0.5 -bottom-0.5 flex size-4 items-center justify-center rounded-full border border-card bg-destructive text-destructive-foreground"
                      aria-hidden="true"
                    >
                      <ArrowUpRightIcon className="size-2.5" />
                    </span>
                  </div>
                  <div className="min-w-0 text-left">
                    <p className="truncate font-sans text-sm font-bold tracking-tight">
                      {scenario.dialogTitle}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">{scenario.partyName}</p>
                  </div>
                </div>
                <span
                  aria-hidden="true"
                  className="flex size-8 items-center justify-center rounded-lg text-muted-foreground"
                >
                  <XIcon className="size-4" />
                </span>
              </div>

              {/* Modal body matching TransactionFormDialog */}
              <div className="space-y-3 p-4 text-left">
                <div className="space-y-1">
                  <span className="block text-xs font-medium text-foreground">
                    Amount in rupees <span aria-hidden="true">*</span>
                  </span>
                  <div className="flex min-h-10 items-center rounded-xl border border-input bg-background px-3 font-sans text-base font-bold tabular-nums text-foreground">
                    {scenario.amount}
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="block text-xs font-medium text-foreground">Note or audio</span>
                  <div className="flex h-10 items-center justify-between gap-2 rounded-xl border border-input bg-background px-2.5">
                    <div className="flex items-center gap-2">
                      <span className="flex size-6 items-center justify-center rounded-full bg-primary/15 text-primary">
                        <PlayIcon className="size-3 fill-current" aria-hidden="true" />
                      </span>
                      <div className="flex items-center gap-0.5" aria-hidden="true">
                        {NOTE_WAVE_BARS.map((weight, idx) => (
                          <span
                            key={idx}
                            style={{ height: `${Math.round(weight * 14)}px` }}
                            className="w-0.5 rounded-full bg-primary/65"
                          />
                        ))}
                      </div>
                    </div>
                    <span className="font-sans text-xs tabular-nums text-muted-foreground">
                      0:03
                    </span>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-1">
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
                        <span>Save entry</span>
                      </>
                    )}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Updated /party/:id balance header + latest 3 transactions aligned at top */}
          {step === "saved" && (
            <div
              aria-label={`${scenario.partyName} updated khata`}
              className="w-full max-w-sm space-y-2.5"
            >
              <div className="rounded-2xl border border-border bg-card px-3.5 py-3 text-card-foreground shadow-xs">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="relative shrink-0">
                      <img
                        src={scenario.avatarSrc}
                        alt={scenario.partyName}
                        className="block aspect-square size-12 shrink-0 rounded-full border border-border object-cover"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute -right-0.5 -bottom-0.5 flex size-4.5 items-center justify-center rounded-full border-2 border-card bg-muted text-foreground"
                      >
                        <PartyIcon className="size-2.5" />
                      </span>
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <p className="truncate font-sans text-base font-bold tracking-tight text-foreground">
                        {scenario.partyName}
                      </p>
                      <p className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <PhoneIcon className="size-3 shrink-0" aria-hidden="true" />
                        <span className="truncate">{scenario.phone}</span>
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="font-sans text-[11px] font-medium text-muted-foreground">
                      {scenario.balanceLabel}
                    </p>
                    <div className="mt-0.5 flex items-center justify-end gap-1">
                      {isSupplier ? (
                        <ArrowUpRightIcon className="size-4 text-destructive" aria-hidden="true" />
                      ) : (
                        <ArrowDownLeftIcon className="size-4 text-primary" aria-hidden="true" />
                      )}
                      <p className="font-sans text-lg font-bold tracking-tight tabular-nums text-foreground">
                        {formatINR(scenario.updatedBalance)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                {scenario.recentTransactions.map((tx) => (
                  <div
                    key={tx.id}
                    className={cn(
                      "flex items-center justify-between gap-3 rounded-xl border px-3 py-2",
                      tx.isNew ? "border-primary/40 bg-primary/5" : "border-border bg-card/80",
                    )}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-sans text-xs font-semibold text-foreground">
                        {tx.label}
                      </p>
                      <p className="truncate font-sans text-[11px] text-muted-foreground">
                        {tx.time}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <span
                        className={cn(
                          "inline-flex items-center gap-0.5 font-sans text-xs font-bold tabular-nums",
                          tx.isDebit ? "text-destructive" : "text-primary",
                        )}
                      >
                        {tx.isDebit ? (
                          <ArrowUpRightIcon className="size-3" aria-hidden="true" />
                        ) : (
                          <ArrowDownLeftIcon className="size-3" aria-hidden="true" />
                        )}
                        <span>{formatINR(tx.amount)}</span>
                      </span>
                      <p className="font-sans text-[11px] tabular-nums text-muted-foreground">
                        Bal {formatINR(tx.balanceAfter)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Fixed-height bottom-right floating voice button replica */}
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
  );
}
