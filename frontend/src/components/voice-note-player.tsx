import { useRef, useState } from "react";
import { Loader2Icon, PauseIcon, PlayIcon } from "lucide-react";
import { toast } from "sonner";
import { useApi } from "@/hooks/use-api";
import { ApiError } from "@/lib/api";
import { AppErrorCode, ERROR_MESSAGES } from "@/lib/errors";
import { cn } from "@/lib/utils";

const WAVEFORM_BARS = [35, 65, 50, 85, 60, 95, 45, 75, 55, 80, 40, 70, 50, 90, 60, 40] as const;

function formatDuration(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) {
    return "0:00";
  }
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

interface VoiceNotePlayerProps {
  src?: string;
  fileId?: string;
  initialDurationSeconds?: number;
  className?: string;
}

export function VoiceNotePlayer({
  src,
  fileId,
  initialDurationSeconds = 0,
  className,
}: VoiceNotePlayerProps) {
  const api = useApi();
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [fetchedUrl, setFetchedUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [loadedDuration, setLoadedDuration] = useState(0);

  const resolvedUrl = src ?? fetchedUrl;
  const duration = loadedDuration > 0 ? loadedDuration : initialDurationSeconds;
  const progress = duration > 0 ? Math.min(1, currentTime / duration) : 0;

  async function handleTogglePlay() {
    if (isPlaying && audioRef.current) {
      audioRef.current.pause();
      return;
    }

    if (resolvedUrl && audioRef.current) {
      void audioRef.current.play();
      return;
    }

    if (!fileId) {
      return;
    }

    setIsLoading(true);
    try {
      const result = await api.getDownloadUrl(fileId);
      setFetchedUrl(result.downloadUrl);
      requestAnimationFrame(() => {
        if (audioRef.current) {
          void audioRef.current.play();
        }
      });
    } catch (error: unknown) {
      const message =
        error instanceof ApiError ? error.message : ERROR_MESSAGES[AppErrorCode.REQUEST_FAILED];
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div
      className={cn(
        "inline-flex w-full max-w-68 items-center gap-2.5 rounded-full border border-border bg-muted/50 py-1.5 pr-3 pl-1.5",
        className,
      )}
    >
      <button
        type="button"
        onClick={handleTogglePlay}
        disabled={isLoading}
        aria-label={isPlaying ? "Pause audio note" : "Play audio note"}
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {isLoading ? (
          <Loader2Icon className="size-3.5 animate-spin" aria-hidden="true" />
        ) : isPlaying ? (
          <PauseIcon className="size-3.5 fill-current" aria-hidden="true" />
        ) : (
          <PlayIcon className="ml-0.5 size-3.5 fill-current" aria-hidden="true" />
        )}
      </button>

      <div className="flex min-w-0 flex-1 items-center gap-[3px]" aria-hidden="true">
        {WAVEFORM_BARS.map((heightPct, index) => {
          const barThreshold = (index + 1) / WAVEFORM_BARS.length;
          const isFilled = progress >= barThreshold;
          return (
            <span
              key={index}
              style={{ height: `${Math.round((heightPct / 100) * 18)}px` }}
              className={cn(
                "w-1 flex-1 rounded-full transition-colors",
                isFilled ? "bg-primary" : "bg-muted-foreground/30",
              )}
            />
          );
        })}
      </div>

      <span className="shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground">
        {isPlaying || currentTime > 0 ? formatDuration(currentTime) : formatDuration(duration)}
      </span>

      {resolvedUrl && (
        <audio
          ref={audioRef}
          src={resolvedUrl}
          preload="metadata"
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) {
              setLoadedDuration(d);
            }
          }}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onEnded={() => {
            setIsPlaying(false);
            setCurrentTime(0);
          }}
          className="hidden"
        />
      )}
    </div>
  );
}
