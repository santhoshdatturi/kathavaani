import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  CheckIcon,
  Loader2Icon,
  PhoneIcon,
  PlayIcon,
  TruckIcon,
  UsersIcon,
  XIcon,
} from "lucide-react";
import {
  DemoPlayPauseButton,
  DemoSpokenPhrase,
  DemoVoiceButton,
  DemoVoiceNotePill,
} from "@/components/home-demo-primitives";
import { useInView } from "@/hooks/use-in-view";
import { useSpacebarToggle } from "@/hooks/use-spacebar-toggle";
import { formatINR } from "@/lib/format";
import { cn } from "@/lib/utils";

type DemoScenarioKey = "customer" | "supplier";
type DemoStep = "idle" | "recording" | "analyzing" | "modal" | "saving" | "saved";

interface DemoTransactionItem {
  id: string;
  label: string;
  note?: string;
  hoursAgo: number;
  amount: number;
  balanceAfter: number;
  isDebit: boolean;
  hasVoiceNote?: boolean;
  voiceDuration?: string;
}

const dateTimeFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});

function formatRelativeTimestamp(hoursAgo: number): string {
  const date = new Date(Date.now() - hoursAgo * 60 * 60 * 1000);
  return dateTimeFormatter.format(date);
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
    avatarSrc: "/demo/demo-customer.jpg",
    spokenPhrase: "Ramesh bought groceries for 500",
    dialogTitle: "Add credit",
    amount: "500",
    updatedBalance: 1700,
    balanceLabel: "To collect",
    recentTransactions: [
      {
        id: "c-1",
        label: "Credit given",
        hoursAgo: 0,
        amount: 500,
        balanceAfter: 1700,
        isDebit: true,
        hasVoiceNote: true,
        voiceDuration: "0:03",
      },
      {
        id: "c-2",
        label: "Payment received",
        note: "UPI transfer",
        hoursAgo: 26,
        amount: 800,
        balanceAfter: 1200,
        isDebit: false,
      },
      {
        id: "c-3",
        label: "Credit given",
        note: "Grocery items",
        hoursAgo: 52,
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
    avatarSrc: "/demo/demo-supplier.jpg",
    spokenPhrase: "Took 2,400 rice and oil stock from Balaji Traders",
    dialogTitle: "Add credit owed",
    amount: "2,400",
    updatedBalance: 6400,
    balanceLabel: "To pay",
    recentTransactions: [
      {
        id: "s-1",
        label: "Credit owed",
        hoursAgo: 0,
        amount: 2400,
        balanceAfter: 6400,
        isDebit: true,
        hasVoiceNote: true,
        voiceDuration: "0:03",
      },
      {
        id: "s-2",
        label: "Payment made",
        note: "Bank transfer",
        hoursAgo: 28,
        amount: 1500,
        balanceAfter: 4000,
        isDebit: false,
      },
      {
        id: "s-3",
        label: "Credit owed",
        note: "Rice and oil stock",
        hoursAgo: 74,
        amount: 5500,
        balanceAfter: 5500,
        isDebit: true,
      },
    ],
  },
};

const NOTE_WAVE_BARS = [0.35, 0.7, 0.5, 0.9, 0.65, 0.85, 0.45, 0.75, 0.55, 0.8, 0.4] as const;

const STEP_DURATIONS_MS: Record<DemoStep, number> = {
  idle: 700,
  recording: 3000,
  analyzing: 850,
  modal: 2200,
  saving: 700,
  saved: 2600,
};

export function HeroVoiceDemo() {
  const [scenarioKey, setScenarioKey] = useState<DemoScenarioKey>("customer");
  const [step, setStep] = useState<DemoStep>("recording");
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [visibleWordCount, setVisibleWordCount] = useState(1);
  const [tick, setTick] = useState(0);
  const [isPaused, setIsPaused] = useState(() => {
    if (typeof window === "undefined") {
      return false;
    }
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef);
  const isEffectivelyPaused = isPaused || !isInView;
  const scenario = DEMO_SCENARIOS[scenarioKey];
  const isSupplier = scenario.key === "supplier";
  const spokenWords = scenario.spokenPhrase.split(" ");

  const togglePaused = useCallback(() => {
    setIsPaused((prev) => !prev);
  }, []);

  useSpacebarToggle(containerRef, togglePaused);

  // Advance through Speak -> Analyze -> Glance -> Auto-save -> Updated Party Balance
  useEffect(() => {
    if (isEffectivelyPaused) {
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
      } else if (step === "modal") {
        setStep("saving");
      } else if (step === "saving") {
        setStep("saved");
      } else {
        setScenarioKey((prev) => (prev === "customer" ? "supplier" : "customer"));
        setRecordingSeconds(0);
        setVisibleWordCount(1);
        setStep("idle");
      }
    }, STEP_DURATIONS_MS[step]);

    return () => window.clearTimeout(timeout);
  }, [step, isEffectivelyPaused, scenarioKey, spokenWords.length]);

  // Animate the 0:00 -> 0:03 timer, word-by-word transcript, and waveform bars while recording
  useEffect(() => {
    if (step !== "recording" || isEffectivelyPaused) {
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
  }, [step, isEffectivelyPaused, spokenWords.length]);

  function handleSelectScenario(nextKey: DemoScenarioKey) {
    setScenarioKey(nextKey);
    setRecordingSeconds(0);
    setVisibleWordCount(1);
    setStep(isPaused ? "saved" : "recording");
  }

  const isModalVisible = step === "modal" || step === "saving";
  const isSaving = step === "saving";
  const PartyIcon = isSupplier ? TruckIcon : UsersIcon;

  return (
    <div ref={containerRef} data-space-demo className="mx-auto w-full max-w-lg space-y-4">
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

        <DemoPlayPauseButton isPaused={isPaused} onToggle={togglePaused} />
      </div>

      {/* Fixed-height stage so transitions never jitter */}
      <div className="relative -mx-4 flex h-[450px] flex-col justify-between overflow-hidden rounded-none bg-muted/35 px-4 py-4 sm:mx-0 sm:h-[460px] sm:rounded-2xl sm:p-5">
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

          {(step === "recording" || step === "analyzing") && (
            <DemoSpokenPhrase
              isRecording={step === "recording"}
              words={spokenWords}
              visibleWordCount={visibleWordCount}
            />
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
                      className="absolute -right-0.5 -bottom-0.5 flex size-4 items-center justify-center rounded-full border border-card bg-muted text-foreground"
                      aria-hidden="true"
                    >
                      <PartyIcon className="size-2.5" />
                    </span>
                  </div>
                  <div className="min-w-0 text-left">
                    <div className="flex items-center gap-1">
                      <p className="truncate font-sans text-sm font-bold tracking-tight">
                        {scenario.dialogTitle}
                      </p>
                      <ArrowUpRightIcon
                        className="size-3.5 shrink-0 text-destructive"
                        aria-hidden="true"
                      />
                    </div>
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
                  <div className="flex min-h-10 items-center gap-1 rounded-xl border border-input bg-background px-3 font-sans text-base font-bold tabular-nums text-foreground">
                    <span aria-hidden="true">₹</span>
                    <span>{scenario.amount}</span>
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
            <div aria-label={`${scenario.partyName} updated katha`} className="w-full space-y-2.5">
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

              <div className="divide-y divide-border rounded-2xl border border-border bg-card px-3.5 text-card-foreground shadow-xs">
                {scenario.recentTransactions.map((tx) => (
                  <div key={tx.id} className="flex items-start justify-between gap-3 py-2.5">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <div
                        className={cn(
                          "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full",
                          tx.isDebit
                            ? "bg-destructive/10 text-destructive"
                            : "bg-primary/10 text-primary",
                        )}
                      >
                        {tx.isDebit ? (
                          <ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
                        ) : (
                          <ArrowDownLeftIcon className="size-3.5" aria-hidden="true" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-sans text-xs font-semibold text-foreground">
                          {tx.label}
                        </p>
                        <p className="mt-0.5 font-sans text-[11px] text-muted-foreground">
                          {formatRelativeTimestamp(tx.hoursAgo)}
                        </p>
                        {tx.note && (
                          <p className="mt-0.5 truncate font-sans text-[11px] text-muted-foreground">
                            {tx.note}
                          </p>
                        )}
                        {tx.hasVoiceNote && (
                          <DemoVoiceNotePill duration={tx.voiceDuration} className="mt-1.5" />
                        )}
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <p
                        className={cn(
                          "font-sans text-xs font-bold tabular-nums",
                          tx.isDebit ? "text-destructive" : "text-primary",
                        )}
                      >
                        {formatINR(tx.amount)}
                      </p>
                      <p className="mt-0.5 font-sans text-[11px] font-medium tabular-nums text-muted-foreground">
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
        <DemoVoiceButton
          state={step === "recording" ? "recording" : step === "analyzing" ? "analyzing" : "idle"}
          seconds={recordingSeconds}
          tick={tick}
        />
      </div>
    </div>
  );
}
