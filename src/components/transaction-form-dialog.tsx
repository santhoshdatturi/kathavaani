import { useEffect, useId, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  CheckIcon,
  Loader2Icon,
  MicIcon,
  SquareIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { CustomerAvatar } from "@/components/customer-avatar";
import { RupeeAmountInput } from "@/components/rupee-amount-input";
import { Button } from "@/components/ui/button";
import { VoiceNotePlayer } from "@/components/voice-note-player";
import { useApi } from "@/hooks/use-api";
import { useAudioRecorder } from "@/hooks/use-audio-recorder";
import {
  useCreateCustomerTransaction,
  useCreateSupplierTransaction,
} from "@/hooks/use-transactions";
import { ApiError, uploadFileToPresignedUrl } from "@/lib/api";
import { AppErrorCode, ERROR_MESSAGES } from "@/lib/errors";
import { getSafeErrorMessage } from "@/lib/toast";
import {
  transactionFormSchema,
  type CustomerTransactionType,
  type LedgerTransactionType,
  type SupplierTransactionType,
  type TransactionFormValues,
} from "@/lib/validations/transaction";

interface TransactionFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  partyKind?: "customer" | "supplier";
  customerId: string;
  customerName: string;
  customerPhotoFileId?: string | null;
  defaultType?: LedgerTransactionType;
  initialAmount?: string;
  initialAudioBlob?: Blob | null;
  initialAudioUrl?: string | null;
  initialAudioDurationSeconds?: number;
}

const LIVE_BARS = [0.45, 0.85, 0.65, 1.0, 0.7, 0.9, 0.5] as const;

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function getDialogTitle(partyKind: "customer" | "supplier", type: LedgerTransactionType): string {
  if (partyKind === "supplier") {
    return type === "credit_received" ? "Add credit owed" : "Record payment";
  }
  return type === "credit_given" ? "Add credit" : "Record payment";
}

function isDebitLikeRed(partyKind: "customer" | "supplier", type: LedgerTransactionType): boolean {
  if (partyKind === "supplier") {
    return type === "credit_received";
  }
  return type === "credit_given";
}

export function TransactionFormDialog({
  open,
  onOpenChange,
  partyKind = "customer",
  customerId,
  customerName,
  customerPhotoFileId = null,
  defaultType = "credit_given",
  initialAmount = "",
  initialAudioBlob = null,
  initialAudioUrl = null,
  initialAudioDurationSeconds = 0,
}: TransactionFormDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const amountId = useId();
  const amountErrorId = useId();
  const noteId = useId();

  const api = useApi();
  const createCustomerTx = useCreateCustomerTransaction(customerId);
  const createSupplierTx = useCreateSupplierTransaction(customerId);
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

  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploadingAudio, setIsUploadingAudio] = useState(false);
  const [isPrefilledCleared, setIsPrefilledCleared] = useState(false);

  const activePrefilledBlob = isPrefilledCleared ? null : initialAudioBlob;
  const activePrefilledUrl = isPrefilledCleared ? null : initialAudioUrl;
  const effectiveAudioBlob = audioBlob ?? activePrefilledBlob ?? null;
  const effectiveAudioUrl = audioUrl ?? activePrefilledUrl ?? null;
  const effectiveDurationSeconds = audioUrl
    ? durationSeconds
    : activePrefilledUrl
      ? initialAudioDurationSeconds
      : 0;

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionFormSchema),
    mode: "onSubmit",
    defaultValues: {
      amount: initialAmount.replace(/,/g, ""),
      note: "",
    },
  });

  const isBusy = createCustomerTx.isPending || createSupplierTx.isPending || isUploadingAudio;
  const isRedDirection = isDebitLikeRed(partyKind, defaultType);
  const dialogTitle = getDialogTitle(partyKind, defaultType);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (open && !dialog.open) {
      reset({
        amount: initialAmount.replace(/,/g, ""),
        note: "",
      });
      setIdempotencyKey(crypto.randomUUID());
      setUploadError(null);
      clearRecording();
      dialog.showModal();
    } else if (!open && dialog.open) {
      if (isRecording) {
        stopRecording();
      }
      dialog.close();
    }
  }, [clearRecording, initialAmount, isRecording, open, reset, stopRecording]);

  function handleDialogClose() {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = "";
    }
    if (isRecording) {
      stopRecording();
    }
    setIsPrefilledCleared(false);
    onOpenChange(false);
  }

  async function onSubmit(values: TransactionFormValues) {
    if (isRecording) {
      stopRecording();
      return;
    }

    setUploadError(null);
    let audioFileId: string | null = null;

    if (effectiveAudioBlob) {
      setIsUploadingAudio(true);
      try {
        const mimeType = effectiveAudioBlob.type || "audio/webm";
        const ext = mimeType.includes("mp4") ? "m4a" : "webm";
        const file = new File([effectiveAudioBlob], `audio-note-${idempotencyKey}.${ext}`, {
          type: mimeType,
        });
        const upload = await api.createUploadUrl({
          filename: file.name,
          mimeType,
          scope: "uploads",
        });
        await uploadFileToPresignedUrl(upload.uploadUrl, file, undefined, mimeType);
        audioFileId = upload.fileId;
      } catch (error: unknown) {
        const message =
          error instanceof ApiError ? error.message : ERROR_MESSAGES[AppErrorCode.UPLOAD_FAILED];
        setUploadError(message);
        setIsUploadingAudio(false);
        return;
      }
      setIsUploadingAudio(false);
    }

    if (partyKind === "supplier") {
      const supplierType: SupplierTransactionType =
        defaultType === "payment_made" ? "payment_made" : "credit_received";
      createSupplierTx.mutate(
        {
          supplier_id: customerId,
          type: supplierType,
          amount: values.amount,
          note: values.note || null,
          audio_file_id: audioFileId,
          idempotency_key: idempotencyKey,
        },
        {
          onSuccess: () => {
            onOpenChange(false);
            window.requestAnimationFrame(() => {
              toast.success(supplierType === "credit_received" ? "Credit saved" : "Payment saved");
            });
          },
        },
      );
      return;
    }

    const customerType: CustomerTransactionType =
      defaultType === "payment_received" ? "payment_received" : "credit_given";
    createCustomerTx.mutate(
      {
        customer_id: customerId,
        type: customerType,
        amount: values.amount,
        note: values.note || null,
        audio_file_id: audioFileId,
        idempotency_key: idempotencyKey,
      },
      {
        onSuccess: () => {
          onOpenChange(false);
          window.requestAnimationFrame(() => {
            toast.success(customerType === "credit_given" ? "Credit saved" : "Payment saved");
          });
        },
      },
    );
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleDialogClose}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-border bg-card p-0 text-card-foreground shadow-lg backdrop:bg-background/75 backdrop:backdrop-blur-xs"
    >
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="relative shrink-0">
            <CustomerAvatar name={customerName} photoFileId={customerPhotoFileId} />
            <span
              className={`absolute -right-0.5 -bottom-0.5 flex size-4.5 items-center justify-center rounded-full border border-card ${
                isRedDirection
                  ? "bg-destructive text-destructive-foreground"
                  : "bg-primary text-primary-foreground"
              }`}
              aria-hidden="true"
            >
              {isRedDirection ? (
                <ArrowUpRightIcon className="size-2.5" />
              ) : (
                <ArrowDownLeftIcon className="size-2.5" />
              )}
            </span>
          </div>
          <div className="min-w-0">
            <h1 id={titleId} className="truncate font-sans text-lg font-bold tracking-tight">
              {dialogTitle}
            </h1>
            <p className="truncate text-xs text-muted-foreground">{customerName}</p>
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Close dialog"
          onClick={() => onOpenChange(false)}
        >
          <XIcon className="size-4" aria-hidden="true" />
        </Button>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4 p-5">
        {Boolean(initialAudioUrl) && !initialAmount && (
          <p className="rounded-xl bg-muted px-3 py-2 text-xs text-muted-foreground">
            Check transaction type and enter the amount before saving.
          </p>
        )}
        <div className="space-y-1.5">
          <label htmlFor={amountId} className="block text-sm font-medium text-foreground">
            Amount in rupees <span aria-hidden="true">*</span>
          </label>
          <Controller
            name="amount"
            control={control}
            render={({ field }) => (
              <RupeeAmountInput
                id={amountId}
                name={field.name}
                ref={field.ref}
                autoFocus
                enterKeyHint="next"
                aria-invalid={errors.amount ? "true" : "false"}
                aria-describedby={errors.amount ? amountErrorId : undefined}
                value={field.value}
                onBlur={field.onBlur}
                onValueChange={field.onChange}
                placeholder="200"
                symbolClassName="left-3.5 text-lg"
                className="min-h-12 pr-3.5 pl-8 text-lg"
              />
            )}
          />
          {errors.amount && (
            <p id={amountErrorId} className="text-xs text-destructive">
              {errors.amount.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor={noteId} className="block text-sm font-medium text-foreground">
            Note or audio
          </label>

          <div className="flex h-12 items-center gap-2 rounded-xl border border-input bg-background px-2 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30">
            {isRecording ? (
              <>
                <div className="flex items-center gap-2 pl-1.5">
                  <span className="size-2.5 animate-pulse rounded-full bg-destructive" />
                  <span className="font-mono text-xs font-semibold tabular-nums text-destructive">
                    {formatTimer(durationSeconds)}
                  </span>
                </div>
                <div className="flex flex-1 items-center justify-center gap-1" aria-hidden="true">
                  {LIVE_BARS.map((weight, idx) => {
                    const barHeight = Math.max(
                      4,
                      Math.round((0.25 + audioLevel * 0.75) * weight * 18),
                    );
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
                  onClick={stopRecording}
                  className="h-10 shrink-0 gap-1.5 rounded-lg px-3.5 sm:h-8 sm:px-3"
                >
                  <SquareIcon className="size-3.5 fill-current" aria-hidden="true" />
                  <span>Stop</span>
                </Button>
              </>
            ) : effectiveAudioUrl ? (
              <>
                <VoiceNotePlayer
                  src={effectiveAudioUrl}
                  initialDurationSeconds={effectiveDurationSeconds}
                  className="h-8 max-w-none flex-1 border-0 bg-transparent py-0 pr-1 pl-0"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Remove audio note"
                  onClick={() => {
                    clearRecording();
                    setIsPrefilledCleared(true);
                  }}
                  className="size-10 shrink-0 text-muted-foreground hover:text-destructive sm:size-8"
                >
                  <Trash2Icon className="size-4" aria-hidden="true" />
                </Button>
              </>
            ) : (
              <>
                <input
                  id={noteId}
                  type="text"
                  enterKeyHint="done"
                  {...register("note")}
                  placeholder="Type note or tap mic"
                  className="h-full min-w-0 flex-1 bg-transparent px-1.5 text-base text-foreground outline-none placeholder:text-muted-foreground"
                />
                <Button
                  type="button"
                  variant="outline"
                  aria-label="Record audio note"
                  onClick={startRecording}
                  className="h-10 shrink-0 gap-1.5 rounded-lg px-3.5 sm:h-9 sm:px-3"
                >
                  <MicIcon className="size-4 text-primary" aria-hidden="true" />
                  <span>Record</span>
                </Button>
              </>
            )}
          </div>

          {(recorderError || uploadError) && (
            <p className="text-xs text-destructive">{recorderError ?? uploadError}</p>
          )}
        </div>

        {(createSupplierTx.isError || createCustomerTx.isError) && (
          <p
            role="alert"
            className="rounded-xl bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
          >
            {getSafeErrorMessage(createSupplierTx.error ?? createCustomerTx.error)}
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            className="min-h-11 rounded-xl"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isBusy || isRecording}
            className="min-h-11 gap-1.5 rounded-xl font-semibold"
          >
            {isBusy ? (
              <>
                <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
                <span>Saving</span>
              </>
            ) : (
              <>
                <CheckIcon className="size-4" aria-hidden="true" />
                <span>Save entry</span>
              </>
            )}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
