import { useEffect, useState } from "react";
import { Loader2Icon, MicIcon, PauseIcon, PlayIcon, SquareIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const LIVE_BARS = [0.45, 0.85, 0.65, 1.0, 0.7, 0.9, 0.5] as const;
const NOTE_WAVE_BARS = [0.35, 0.7, 0.5, 0.9, 0.65, 0.85, 0.45, 0.75, 0.55, 0.8, 0.4] as const;

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function DemoPlayPauseButton({
  isPaused,
  onToggle,
  ariaLabelPrefix = "demo",
  className,
}: {
  isPaused: boolean;
  onToggle: () => void;
  ariaLabelPrefix?: string;
  className?: string;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      onClick={(event) => {
        if (event.detail > 0) {
          event.currentTarget.blur();
        }
        onToggle();
      }}
      aria-label={isPaused ? `Play ${ariaLabelPrefix} (Space)` : `Pause ${ariaLabelPrefix} (Space)`}
      aria-keyshortcuts="Space"
      className={cn("h-12 gap-1.5 rounded-xl px-3.5 text-xs font-medium sm:h-10", className)}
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
  );
}

export function DemoSpokenPhrase({
  isRecording,
  words,
  visibleWordCount,
}: {
  isRecording: boolean;
  words: ReadonlyArray<string>;
  visibleWordCount: number;
}) {
  return (
    <div className="w-full max-w-md space-y-3 text-center">
      <div className="flex h-6 items-center justify-center">
        {isRecording && (
          <div className="inline-flex items-center gap-2 rounded-full bg-destructive/10 px-3 py-1 text-xs font-medium text-destructive">
            <span className="size-2 animate-pulse rounded-full bg-destructive" aria-hidden="true" />
            <span>Listening</span>
          </div>
        )}
      </div>
      <p className="rounded-2xl border border-border bg-card px-4 py-3.5 font-sans text-base font-medium text-foreground shadow-xs">
        &ldquo;{words.slice(0, isRecording ? visibleWordCount : words.length).join(" ")}&rdquo;
      </p>
    </div>
  );
}

export function DemoVoiceNotePill({
  duration = "0:03",
  className,
}: {
  duration?: string;
  className?: string;
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!isPlaying) {
      return;
    }

    const stepMs = 80;
    const totalMs = 3000;
    const interval = window.setInterval(() => {
      setProgress((prev) => {
        const next = prev + stepMs / totalMs;
        if (next >= 1) {
          setIsPlaying(false);
          return 0;
        }
        return next;
      });
    }, stepMs);

    return () => window.clearInterval(interval);
  }, [isPlaying]);

  const elapsedSeconds = Math.round(progress * 3);
  const displayTime = isPlaying ? formatTimer(elapsedSeconds) : duration;

  return (
    <button
      type="button"
      aria-label={isPlaying ? "Pause sample voice note" : "Play sample voice note"}
      onClick={(event) => {
        if (event.detail > 0) {
          event.currentTarget.blur();
        }
        if (isPlaying) {
          setIsPlaying(false);
          setProgress(0);
        } else {
          setProgress(0);
          setIsPlaying(true);
        }
      }}
      className={cn(
        "flex w-44 items-center gap-2 rounded-full border border-border bg-muted/50 px-2 py-1 text-left transition-colors hover:bg-muted",
        className,
      )}
    >
      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
        {isPlaying ? (
          <PauseIcon className="size-2.5 fill-current" aria-hidden="true" />
        ) : (
          <PlayIcon className="ml-0.5 size-2.5 fill-current" aria-hidden="true" />
        )}
      </span>
      <div className="flex min-w-0 flex-1 items-center gap-[2px]" aria-hidden="true">
        {NOTE_WAVE_BARS.map((weight, idx) => {
          const barThreshold = (idx + 1) / NOTE_WAVE_BARS.length;
          const isFilled = isPlaying && progress >= barThreshold;
          return (
            <span
              key={idx}
              style={{ height: `${Math.round(weight * 12)}px` }}
              className={cn(
                "w-0.5 flex-1 rounded-full transition-colors",
                isFilled ? "bg-primary" : "bg-muted-foreground/35",
              )}
            />
          );
        })}
      </div>
      <span className="shrink-0 font-sans text-[11px] tabular-nums text-muted-foreground">
        {displayTime}
      </span>
    </button>
  );
}

export function DemoVoiceButton({
  state,
  seconds,
  tick,
}: {
  state: "idle" | "recording" | "analyzing";
  seconds: number;
  tick: number;
}) {
  return (
    <div className="flex h-12 shrink-0 items-end justify-end">
      {state === "recording" ? (
        <div className="flex max-w-full items-center gap-2">
          <span
            aria-hidden="true"
            className="flex size-12 shrink-0 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-lg"
          >
            <XIcon className="size-4" />
          </span>
          <div className="flex h-12 min-w-0 items-center gap-2 rounded-full border border-border bg-card pr-1.5 pl-3 text-card-foreground shadow-lg sm:gap-2.5">
            <span className="size-2 animate-pulse rounded-full bg-destructive" aria-hidden="true" />
            <span className="font-sans text-xs font-semibold tabular-nums text-destructive">
              {formatTimer(seconds)}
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
      ) : state === "analyzing" ? (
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
  );
}
