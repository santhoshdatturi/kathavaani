import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { AlertCircleIcon, Loader2Icon, MicIcon, SquareIcon, XIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useApi } from "@/hooks/use-api";
import { useAudioRecorder } from "@/hooks/use-audio-recorder";
import { ApiError } from "@/lib/api";
import { AppErrorCode, ERROR_MESSAGES } from "@/lib/errors";
import type {
  CustomerResolutionResult,
  SupplierResolutionResult,
} from "@/lib/validations/customer";
import type {
  CustomerTransactionType,
  LedgerTransactionType,
  SupplierTransactionType,
} from "@/lib/validations/transaction";
import type {
  VoiceAction,
  VoiceBatchItem,
  VoicePartyDetails,
  VoiceReminderPayload,
} from "@/lib/validations/voice";

export interface VoiceExtractionPayload {
  action: VoiceAction;
  type: LedgerTransactionType | null;
  amount: string | null;
  reminder?: VoiceReminderPayload | null;
  audioBlob: Blob;
  audioUrl: string;
  durationSeconds: number;
}

export interface VoiceResultPayload {
  action: VoiceAction;
  partyQuery: string | null;
  customerType: CustomerTransactionType | null;
  customerAmount: string | null;
  supplierType: SupplierTransactionType | null;
  supplierAmount: string | null;
  customerResolution: CustomerResolutionResult | null;
  supplierResolution: SupplierResolutionResult | null;
  partyDetails: VoicePartyDetails | null;
  batchItems: VoiceBatchItem[];
  reminder: VoiceReminderPayload | null;
  audioBlob: Blob;
  audioUrl: string;
  durationSeconds: number;
}

interface FloatingVoiceButtonProps {
  partyKind?: "customer" | "supplier";
  customerId?: string;
  disabled?: boolean;
  onExtracted?: (payload: VoiceExtractionPayload) => void;
  onVoiceExtracted?: (payload: VoiceResultPayload) => void;
}

const LIVE_BARS = [0.45, 0.85, 0.65, 1.0, 0.7] as const;

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function FloatingVoiceButton({
  partyKind = "customer",
  customerId,
  disabled = false,
  onExtracted,
  onVoiceExtracted,
}: FloatingVoiceButtonProps) {
  const api = useApi();
  const {
    isRecording,
    durationSeconds,
    audioLevel,
    audioBlob,
    audioUrl,
    recorderError,
    startRecording,
    stopRecording,
    clearRecording,
  } = useAudioRecorder();

  const awaitingBlobRef = useRef(false);
  const errorTimerRef = useRef<number | null>(null);
  const [isErrorShaking, setIsErrorShaking] = useState(false);

  function triggerVoiceError(message: string) {
    toast.error(message);
    if (errorTimerRef.current !== null) {
      window.clearTimeout(errorTimerRef.current);
    }
    setIsErrorShaking(false);
    window.requestAnimationFrame(() => {
      setIsErrorShaking(true);
      errorTimerRef.current = window.setTimeout(() => {
        setIsErrorShaking(false);
        errorTimerRef.current = null;
      }, 650);
    });
  }

  useEffect(() => {
    return () => {
      if (errorTimerRef.current !== null) {
        window.clearTimeout(errorTimerRef.current);
      }
    };
  }, []);

  const extractMutation = useMutation({
    mutationFn: async (input: { blob: Blob; url: string; duration: number }) => {
      const mimeType = input.blob.type || "audio/webm";
      const ext = mimeType.includes("mp4") ? "m4a" : "webm";
      const file = new File([input.blob], `voice-cmd.${ext}`, { type: mimeType });
      if (customerId && partyKind === "supplier") {
        const result = await api.extractSupplierVoice(customerId, file);
        return { kind: "party" as const, result, ...input };
      }
      if (customerId) {
        const result = await api.extractCustomerVoice(customerId, file);
        return { kind: "party" as const, result, ...input };
      }
      const voiceResult = await api.extractVoice(file);
      return { kind: "voice" as const, result: voiceResult, ...input };
    },
    onSuccess: (payload) => {
      if (payload.kind === "party") {
        if (payload.result.action === "unknown") {
          triggerVoiceError(
            payload.result.error_message ??
              "Could not understand the command. Please speak clearly again.",
          );
          clearRecording();
          return;
        }
        if (payload.result.action === "payment_request") {
          const rem = "reminder" in payload.result ? payload.result.reminder : null;
          if (!rem || rem.entries.length === 0) {
            triggerVoiceError("This customer has no pending dues.");
            clearRecording();
            return;
          }
          clearRecording();
          onExtracted?.({
            action: payload.result.action,
            type: null,
            amount: null,
            reminder: rem,
            audioBlob: payload.blob,
            audioUrl: payload.url,
            durationSeconds: payload.duration,
          });
          return;
        }
        onExtracted?.({
          action: payload.result.action,
          type: payload.result.transaction?.type ?? null,
          amount: payload.result.transaction?.amount ?? null,
          reminder: null,
          audioBlob: payload.blob,
          audioUrl: payload.url,
          durationSeconds: payload.duration,
        });
        return;
      }

      const voiceRes = payload.result;
      if (voiceRes.action === "unknown") {
        triggerVoiceError(
          voiceRes.error_message ?? "Could not understand the command. Please speak clearly again.",
        );
        clearRecording();
        return;
      }

      if (
        voiceRes.action === "create_customer" ||
        voiceRes.action === "create_supplier" ||
        voiceRes.action === "create_party"
      ) {
        clearRecording();
        onVoiceExtracted?.({
          action: voiceRes.action,
          partyQuery: voiceRes.party_query,
          customerType: null,
          customerAmount: null,
          supplierType: null,
          supplierAmount: null,
          customerResolution: null,
          supplierResolution: null,
          partyDetails: voiceRes.party_details ?? null,
          batchItems: [],
          reminder: null,
          audioBlob: payload.blob,
          audioUrl: payload.url,
          durationSeconds: payload.duration,
        });
        return;
      }

      if (voiceRes.action === "batch") {
        if (voiceRes.batch_items.length === 0) {
          triggerVoiceError(
            voiceRes.error_message ??
              "Could not understand any ledger entries. Please speak clearly again.",
          );
          clearRecording();
          return;
        }
        const hasAnyResolvable = voiceRes.batch_items.some((item) => {
          const res =
            item.action === "supplier_transaction"
              ? item.supplier_resolution
              : item.customer_resolution;
          return res?.status === "matched" || res?.status === "ambiguous";
        });
        if (!hasAnyResolvable) {
          const isSup = voiceRes.batch_items.some((item) => item.action === "supplier_transaction");
          triggerVoiceError(
            isSup
              ? "No matching suppliers found for the spoken entries."
              : "No matching customers found for the spoken entries.",
          );
          clearRecording();
          return;
        }
        onVoiceExtracted?.({
          action: voiceRes.action,
          partyQuery: null,
          customerType: null,
          customerAmount: null,
          supplierType: null,
          supplierAmount: null,
          customerResolution: null,
          supplierResolution: null,
          partyDetails: null,
          batchItems: voiceRes.batch_items,
          reminder: null,
          audioBlob: payload.blob,
          audioUrl: payload.url,
          durationSeconds: payload.duration,
        });
        return;
      }

      if (
        voiceRes.action === "search_customer" ||
        voiceRes.action === "search_supplier" ||
        voiceRes.action === "search_party"
      ) {
        const custCount = voiceRes.customer_resolution?.customer
          ? 1
          : (voiceRes.customer_resolution?.candidates.length ?? 0);
        const supCount = voiceRes.supplier_resolution?.supplier
          ? 1
          : (voiceRes.supplier_resolution?.candidates.length ?? 0);
        if (custCount + supCount === 0) {
          const targetLabel =
            voiceRes.action === "search_customer"
              ? "customer"
              : voiceRes.action === "search_supplier"
                ? "supplier"
                : "customer or supplier";
          triggerVoiceError(
            voiceRes.party_query
              ? `No matching ${targetLabel} found for "${voiceRes.party_query}".`
              : `No matching ${targetLabel} found.`,
          );
          clearRecording();
          return;
        }
        clearRecording();
        onVoiceExtracted?.({
          action: voiceRes.action,
          partyQuery: voiceRes.party_query,
          customerType: null,
          customerAmount: null,
          supplierType: null,
          supplierAmount: null,
          customerResolution: voiceRes.customer_resolution,
          supplierResolution: voiceRes.supplier_resolution,
          partyDetails: null,
          batchItems: [],
          reminder: null,
          audioBlob: payload.blob,
          audioUrl: payload.url,
          durationSeconds: payload.duration,
        });
        return;
      }

      if (voiceRes.action === "payment_request") {
        const rem = voiceRes.reminder;
        const custRes = voiceRes.customer_resolution;
        if (rem?.mode === "single" && voiceRes.party_query) {
          if (custRes?.status !== "matched" && custRes?.status !== "ambiguous") {
            triggerVoiceError(`No matching customer found for "${voiceRes.party_query}".`);
            clearRecording();
            return;
          }
          if (custRes.status === "matched" && (rem.entries.length ?? 0) === 0) {
            const name = custRes.customer?.name ?? voiceRes.party_query;
            triggerVoiceError(`${name} has no pending dues.`);
            clearRecording();
            return;
          }
        } else if (!rem || rem.entries.length === 0) {
          triggerVoiceError("No customers currently have matching pending dues.");
          clearRecording();
          return;
        }
        clearRecording();
        onVoiceExtracted?.({
          action: voiceRes.action,
          partyQuery: voiceRes.party_query,
          customerType: null,
          customerAmount: null,
          supplierType: null,
          supplierAmount: null,
          customerResolution: voiceRes.customer_resolution,
          supplierResolution: null,
          partyDetails: null,
          batchItems: [],
          reminder: rem,
          audioBlob: payload.blob,
          audioUrl: payload.url,
          durationSeconds: payload.duration,
        });
        return;
      }

      if (voiceRes.action === "customer_transaction") {
        const status = voiceRes.customer_resolution?.status;
        if (status !== "matched" && status !== "ambiguous") {
          triggerVoiceError(
            voiceRes.party_query
              ? `No matching customer found for "${voiceRes.party_query}".`
              : "Could not identify the customer. Please speak clearly again.",
          );
          clearRecording();
          return;
        }
      }

      if (voiceRes.action === "supplier_transaction") {
        const status = voiceRes.supplier_resolution?.status;
        if (status !== "matched" && status !== "ambiguous") {
          triggerVoiceError(
            voiceRes.party_query
              ? `No matching supplier found for "${voiceRes.party_query}".`
              : "Could not identify the supplier. Please speak clearly again.",
          );
          clearRecording();
          return;
        }
      }

      onVoiceExtracted?.({
        action: voiceRes.action,
        partyQuery: voiceRes.party_query,
        customerType: voiceRes.customer_transaction?.type ?? null,
        customerAmount: voiceRes.customer_transaction?.amount ?? null,
        supplierType: voiceRes.supplier_transaction?.type ?? null,
        supplierAmount: voiceRes.supplier_transaction?.amount ?? null,
        customerResolution: voiceRes.customer_resolution,
        supplierResolution: voiceRes.supplier_resolution,
        partyDetails: null,
        batchItems: [],
        reminder: null,
        audioBlob: payload.blob,
        audioUrl: payload.url,
        durationSeconds: payload.duration,
      });
    },
    onError: (error: unknown) => {
      const message =
        error instanceof ApiError ? error.message : ERROR_MESSAGES[AppErrorCode.REQUEST_FAILED];
      triggerVoiceError(message);
      clearRecording();
    },
  });

  useEffect(() => {
    if (recorderError) {
      toast.error(recorderError);
    }
  }, [recorderError]);

  useEffect(() => {
    if (!awaitingBlobRef.current || !audioBlob || !audioUrl) {
      return;
    }
    awaitingBlobRef.current = false;
    extractMutation.mutate({ blob: audioBlob, url: audioUrl, duration: durationSeconds });
  }, [audioBlob, audioUrl, durationSeconds, extractMutation]);

  function handleStart() {
    clearRecording();
    awaitingBlobRef.current = false;
    void startRecording();
  }

  function handleStop() {
    awaitingBlobRef.current = true;
    stopRecording();
  }

  function handleCancel() {
    awaitingBlobRef.current = false;
    stopRecording();
    clearRecording();
  }

  if (extractMutation.isPending) {
    return (
      <div className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 flex h-15 max-w-[calc(100vw-2rem)] items-center gap-2.5 rounded-full border border-border bg-card px-5 text-card-foreground shadow-lg sm:right-8 sm:bottom-8 sm:h-14">
        <Loader2Icon className="size-5 animate-spin text-primary" aria-hidden="true" />
        <span className="text-sm font-semibold">Analyzing</span>
      </div>
    );
  }

  if (isRecording) {
    return (
      <div className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 flex max-w-[calc(100vw-2rem)] items-center gap-2 sm:right-8 sm:bottom-8 sm:gap-2.5">
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Cancel recording"
          onClick={handleCancel}
          className="size-15 shrink-0 rounded-full border-border bg-card text-muted-foreground shadow-lg hover:text-foreground sm:size-14"
        >
          <XIcon className="size-5" aria-hidden="true" />
        </Button>

        <div className="flex h-15 min-w-0 items-center gap-2.5 rounded-full border border-border bg-card pr-2 pl-3.5 text-card-foreground shadow-lg sm:h-14 sm:gap-3 sm:pl-4">
          <span className="size-2.5 animate-pulse rounded-full bg-destructive" aria-hidden="true" />
          <span className="font-mono text-xs font-semibold tabular-nums text-destructive">
            {formatTimer(durationSeconds)}
          </span>
          <div className="flex items-center gap-1" aria-hidden="true">
            {LIVE_BARS.map((weight, idx) => {
              const barHeight = Math.max(4, Math.round((0.25 + audioLevel * 0.75) * weight * 18));
              return (
                <span
                  key={idx}
                  style={{ height: `${barHeight}px` }}
                  className="w-1 rounded-full bg-destructive transition-[height] duration-75"
                />
              );
            })}
          </div>
          <Button
            type="button"
            variant="destructive"
            onClick={handleStop}
            className="h-11 gap-1.5 rounded-full px-4 font-semibold sm:h-10"
          >
            <SquareIcon className="size-3.5 fill-current" aria-hidden="true" />
            <span>Stop</span>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <Button
      type="button"
      size="icon"
      variant={isErrorShaking ? "destructive" : "default"}
      disabled={disabled}
      onClick={handleStart}
      aria-label="Record voice transaction"
      className={`fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 size-15 rounded-full shadow-lg sm:right-8 sm:bottom-8 sm:size-14 ${
        isErrorShaking ? "animate-mic-shake" : ""
      }`}
    >
      {isErrorShaking ? (
        <AlertCircleIcon className="size-6" aria-hidden="true" />
      ) : (
        <MicIcon className="size-6" aria-hidden="true" />
      )}
    </Button>
  );
}
