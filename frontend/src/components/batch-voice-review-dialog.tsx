import { useEffect, useId, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertCircleIcon,
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  CheckIcon,
  Loader2Icon,
  TruckIcon,
  UsersIcon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";
import { CustomerAvatar } from "@/components/customer-avatar";
import { RupeeAmountInput } from "@/components/rupee-amount-input";
import { Button } from "@/components/ui/button";
import { VoiceNotePlayer } from "@/components/voice-note-player";
import { useApi } from "@/hooks/use-api";
import { CUSTOMERS_QUERY_KEY } from "@/hooks/use-customers";
import { DASHBOARD_QUERY_KEY } from "@/hooks/use-dashboard";
import { SUPPLIERS_QUERY_KEY } from "@/hooks/use-suppliers";
import {
  CUSTOMER_TRANSACTIONS_QUERY_KEY,
  SUPPLIER_TRANSACTIONS_QUERY_KEY,
} from "@/hooks/use-transactions";
import { ApiError, uploadFileToPresignedUrl } from "@/lib/api";
import { AppErrorCode, ERROR_MESSAGES } from "@/lib/errors";
import { formatINR } from "@/lib/format";
import { getSafeErrorMessage } from "@/lib/toast";
import type { Party } from "@/lib/validations/customer";
import type {
  CustomerTransactionType,
  SupplierTransactionType,
} from "@/lib/validations/transaction";
import type { VoiceBatchItem } from "@/lib/validations/voice";

interface BatchTransactionDraft {
  id: string;
  idempotencyKey: string;
  txDirection: "credit" | "payment";
  amount: string;
  partyQuery: string | null;
  resolutionStatus: "matched" | "ambiguous" | "not_found";
  candidates: Party[];
  selectedParty: Party | null;
  isPickingCandidate: boolean;
}

interface BatchVoiceReviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: VoiceBatchItem[];
  defaultCreateKind?: "customer" | "supplier";
  audioBlob: Blob | null;
  audioUrl: string | null;
  durationSeconds: number;
}

function inferBatchPartyKind(
  items: VoiceBatchItem[],
  fallback: "customer" | "supplier",
): "customer" | "supplier" {
  for (const item of items) {
    if (item.action === "supplier_transaction") {
      return "supplier";
    }
    if (item.action === "customer_transaction") {
      return "customer";
    }
  }
  return fallback;
}

function buildInitialDrafts(
  items: VoiceBatchItem[],
  partyKind: "customer" | "supplier",
): BatchTransactionDraft[] {
  return items.map((item) => {
    const tx = partyKind === "supplier" ? item.supplier_transaction : item.customer_transaction;
    const txDirection: "credit" | "payment" =
      tx?.type === "payment_received" || tx?.type === "payment_made" ? "payment" : "credit";

    const res = partyKind === "supplier" ? item.supplier_resolution : item.customer_resolution;
    const matchedParty =
      partyKind === "supplier"
        ? (item.supplier_resolution?.supplier ?? null)
        : (item.customer_resolution?.customer ?? null);
    const candidates = res?.candidates ?? [];
    const resolutionStatus =
      matchedParty !== null ? "matched" : candidates.length > 0 ? "ambiguous" : "not_found";

    return {
      id: crypto.randomUUID(),
      idempotencyKey: crypto.randomUUID(),
      txDirection,
      amount: tx?.amount ?? "",
      partyQuery: item.party_query,
      resolutionStatus,
      candidates: matchedParty ? [matchedParty] : candidates,
      selectedParty: matchedParty,
      isPickingCandidate: resolutionStatus === "ambiguous",
    };
  });
}

function isValidAmount(raw: string): boolean {
  const trimmed = raw.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
    return false;
  }
  const value = Number.parseFloat(trimmed);
  return Number.isFinite(value) && value > 0;
}

function isDraftValid(row: BatchTransactionDraft): boolean {
  return row.selectedParty !== null && isValidAmount(row.amount);
}

function getDirectionTooltip(
  partyKind: "customer" | "supplier",
  direction: "credit" | "payment",
): string {
  if (partyKind === "customer") {
    return direction === "credit"
      ? "Credit given (tap to switch to payment received)"
      : "Payment received (tap to switch to credit given)";
  }
  return direction === "credit"
    ? "Credit owed (tap to switch to payment made)"
    : "Payment made (tap to switch to credit owed)";
}

export function BatchVoiceReviewDialog({
  open,
  onOpenChange,
  items,
  defaultCreateKind = "customer",
  audioBlob,
  audioUrl,
  durationSeconds,
}: BatchVoiceReviewDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const api = useApi();
  const queryClient = useQueryClient();

  const partyKind = inferBatchPartyKind(items, defaultCreateKind);
  const isSupplierBatch = partyKind === "supplier";

  const [rows, setRows] = useState<BatchTransactionDraft[]>(() =>
    buildInitialDrafts(items, partyKind),
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  function handleDialogClose() {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = "";
    }
    if (!isSubmitting) {
      onOpenChange(false);
    }
  }

  function updateRow(id: string, updater: (prev: BatchTransactionDraft) => BatchTransactionDraft) {
    setRows((prev) => prev.map((row) => (row.id === id ? updater(row) : row)));
  }

  function removeRow(id: string) {
    setRows((prev) => prev.filter((row) => row.id !== id));
  }

  const allRowsValid = rows.length > 0 && rows.every(isDraftValid);

  async function handleConfirmAll() {
    if (!allRowsValid || isSubmitting) {
      return;
    }

    setSubmitError(null);
    setIsSubmitting(true);

    let sharedAudioFileId: string | null = null;
    if (audioBlob) {
      try {
        const mimeType = audioBlob.type || "audio/webm";
        const ext = mimeType.includes("mp4") ? "m4a" : "webm";
        const file = new File([audioBlob], `batch-voice-${Date.now()}.${ext}`, {
          type: mimeType,
        });
        const upload = await api.createUploadUrl({
          filename: file.name,
          mimeType,
          scope: "uploads",
        });
        await uploadFileToPresignedUrl(upload.uploadUrl, file, undefined, mimeType);
        sharedAudioFileId = upload.fileId;
      } catch (error: unknown) {
        const message =
          error instanceof ApiError ? error.message : ERROR_MESSAGES[AppErrorCode.UPLOAD_FAILED];
        setSubmitError(message);
        setIsSubmitting(false);
        return;
      }
    }

    const savedIds = new Set<string>();
    let savedCount = 0;

    try {
      for (const row of rows) {
        if (!row.selectedParty) {
          continue;
        }
        const amountValue = row.amount.trim();

        if (isSupplierBatch) {
          const supplierType: SupplierTransactionType =
            row.txDirection === "payment" ? "payment_made" : "credit_received";
          await api.createSupplierTransaction({
            supplier_id: row.selectedParty.id,
            type: supplierType,
            amount: amountValue,
            note: null,
            audio_file_id: sharedAudioFileId,
            idempotency_key: row.idempotencyKey,
          });
        } else {
          const customerType: CustomerTransactionType =
            row.txDirection === "payment" ? "payment_received" : "credit_given";
          await api.createCustomerTransaction({
            customer_id: row.selectedParty.id,
            type: customerType,
            amount: amountValue,
            note: null,
            audio_file_id: sharedAudioFileId,
            idempotency_key: row.idempotencyKey,
          });
        }

        savedIds.add(row.id);
        savedCount += 1;
      }
    } catch (error: unknown) {
      if (savedIds.size > 0) {
        setRows((prev) => prev.filter((row) => !savedIds.has(row.id)));
        void queryClient.invalidateQueries({ queryKey: CUSTOMERS_QUERY_KEY });
        void queryClient.invalidateQueries({ queryKey: SUPPLIERS_QUERY_KEY });
        void queryClient.invalidateQueries({ queryKey: CUSTOMER_TRANSACTIONS_QUERY_KEY });
        void queryClient.invalidateQueries({ queryKey: SUPPLIER_TRANSACTIONS_QUERY_KEY });
        void queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
      }
      setSubmitError(getSafeErrorMessage(error));
      setIsSubmitting(false);
      return;
    }

    await Promise.all([
      queryClient.invalidateQueries({ queryKey: CUSTOMERS_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: SUPPLIERS_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: CUSTOMER_TRANSACTIONS_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: SUPPLIER_TRANSACTIONS_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY }),
    ]);

    setIsSubmitting(false);
    onOpenChange(false);
    window.requestAnimationFrame(() => {
      toast.success(`Saved ${savedCount} ledger ${savedCount === 1 ? "entry" : "entries"}`);
    });
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleDialogClose}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-border bg-card p-0 text-card-foreground shadow-lg backdrop:bg-background/75 backdrop:backdrop-blur-xs"
    >
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground">
            {isSupplierBatch ? (
              <TruckIcon className="size-4.5" aria-hidden="true" />
            ) : (
              <UsersIcon className="size-4.5" aria-hidden="true" />
            )}
          </div>
          <div>
            <h1 id={titleId} className="font-sans text-base font-bold tracking-tight">
              {isSupplierBatch ? "Supplier transactions" : "Customer transactions"}
            </h1>
            <p className="text-xs text-muted-foreground">
              {rows.length} {rows.length === 1 ? "entry" : "entries"} detected
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => !isSubmitting && onOpenChange(false)}
          disabled={isSubmitting}
          aria-label="Close review dialog"
          className="size-10 sm:size-8"
        >
          <XIcon className="size-4" aria-hidden="true" />
        </Button>
      </div>

      <div className="max-h-[60vh] space-y-2.5 overflow-y-auto p-4">
        {submitError && (
          <div className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive">
            <AlertCircleIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{submitError}</span>
          </div>
        )}

        {rows.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
            No entries in queue.
          </div>
        ) : (
          rows.map((row, idx) => {
            const isCredit = row.txDirection === "credit";
            const amountInvalid = !isValidAmount(row.amount);
            const isNotFound = row.resolutionStatus === "not_found";
            const directionTooltip = getDirectionTooltip(partyKind, row.txDirection);

            return (
              <div
                key={row.id}
                className={`rounded-xl border bg-background p-3 transition-colors ${
                  isNotFound || row.selectedParty === null || amountInvalid
                    ? "border-warning/50 bg-warning/5"
                    : "border-border"
                }`}
              >
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    {row.selectedParty && !row.isPickingCandidate ? (
                      <>
                        <CustomerAvatar
                          name={row.selectedParty.name}
                          photoFileId={row.selectedParty.photo_file_id}
                          size="md"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-sm font-semibold text-foreground">
                              {row.selectedParty.name}
                            </p>
                            {row.candidates.length > 1 && (
                              <button
                                type="button"
                                disabled={isSubmitting}
                                onClick={() =>
                                  updateRow(row.id, (prev) => ({
                                    ...prev,
                                    isPickingCandidate: true,
                                  }))
                                }
                                className="shrink-0 text-[11px] font-medium text-muted-foreground hover:text-foreground"
                              >
                                Switch
                              </button>
                            )}
                          </div>
                          <p className="flex items-center gap-1 truncate text-xs">
                            {(() => {
                              const parsedBalance = Number.parseFloat(
                                row.selectedParty.outstanding_balance,
                              );
                              const balanceNum = Number.isFinite(parsedBalance) ? parsedBalance : 0;
                              const isPositive = balanceNum > 0;
                              const isNegative = balanceNum < 0;
                              return (
                                <>
                                  {!isSupplierBatch && isPositive && (
                                    <ArrowDownLeftIcon
                                      className="size-3.5 shrink-0 text-primary"
                                      aria-hidden="true"
                                    />
                                  )}
                                  {isSupplierBatch && isPositive && (
                                    <ArrowUpRightIcon
                                      className="size-3.5 shrink-0 text-destructive"
                                      aria-hidden="true"
                                    />
                                  )}
                                  {isNegative && (
                                    <span
                                      className={`font-sans font-bold ${
                                        isSupplierBatch ? "text-primary" : "text-destructive"
                                      }`}
                                      aria-hidden="true"
                                    >
                                      -
                                    </span>
                                  )}
                                  <span
                                    className={`font-sans font-bold tabular-nums ${
                                      isPositive || isNegative
                                        ? "text-foreground"
                                        : "text-muted-foreground"
                                    }`}
                                  >
                                    {formatINR(Math.abs(balanceNum))}
                                  </span>
                                </>
                              );
                            })()}
                          </p>
                        </div>
                      </>
                    ) : (
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-warning/15 text-warning">
                          {isSupplierBatch ? (
                            <TruckIcon className="size-4" aria-hidden="true" />
                          ) : (
                            <UsersIcon className="size-4" aria-hidden="true" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {row.partyQuery ?? `Unknown ${partyKind}`}
                          </p>
                          <p className="text-[11px] font-medium text-warning">
                            {row.candidates.length > 0
                              ? `Select ${partyKind} below`
                              : `No matching ${partyKind} found`}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:shrink-0 sm:justify-end">
                    <button
                      type="button"
                      disabled={isSubmitting}
                      title={directionTooltip}
                      aria-label={directionTooltip}
                      onClick={() =>
                        updateRow(row.id, (prev) => ({
                          ...prev,
                          txDirection: prev.txDirection === "credit" ? "payment" : "credit",
                        }))
                      }
                      className={`flex size-10 shrink-0 items-center justify-center rounded-full transition-colors sm:size-8 ${
                        isCredit
                          ? "bg-destructive/15 text-destructive hover:bg-destructive/25"
                          : "bg-primary/15 text-primary hover:bg-primary/25"
                      }`}
                    >
                      {isCredit ? (
                        <ArrowUpRightIcon className="size-4" aria-hidden="true" />
                      ) : (
                        <ArrowDownLeftIcon className="size-4" aria-hidden="true" />
                      )}
                    </button>

                    <RupeeAmountInput
                      disabled={isSubmitting}
                      value={row.amount}
                      aria-label={`Amount for entry ${idx + 1}`}
                      aria-invalid={amountInvalid}
                      placeholder="0"
                      wrapperClassName="flex-1 sm:w-28 sm:flex-none"
                      symbolClassName="left-2.5 text-xs"
                      className="h-10 pr-2.5 pl-6 sm:h-8"
                      onValueChange={(next) =>
                        updateRow(row.id, (prev) => ({ ...prev, amount: next }))
                      }
                    />

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={isSubmitting}
                      onClick={() => removeRow(row.id)}
                      aria-label={`Remove entry ${idx + 1}`}
                      className="size-10 text-muted-foreground hover:text-destructive sm:size-7"
                    >
                      <XIcon className="size-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </div>

                {row.candidates.length > 0 &&
                  (row.isPickingCandidate || row.selectedParty === null) && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-border/70 pt-2.5">
                      {row.candidates.map((candidate) => (
                        <button
                          key={candidate.id}
                          type="button"
                          disabled={isSubmitting}
                          onClick={() =>
                            updateRow(row.id, (prev) => ({
                              ...prev,
                              selectedParty: candidate,
                              isPickingCandidate: false,
                            }))
                          }
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                            row.selectedParty?.id === candidate.id
                              ? "border-primary bg-primary/10 text-primary"
                              : "border-border bg-card hover:bg-accent"
                          }`}
                        >
                          <CustomerAvatar
                            name={candidate.name}
                            photoFileId={candidate.photo_file_id}
                            size="md"
                          />
                          <span>{candidate.name}</span>
                        </button>
                      ))}
                    </div>
                  )}
              </div>
            );
          })
        )}
      </div>

      <div className="space-y-3 border-t border-border px-5 py-4">
        {audioUrl && rows.length > 0 && (
          <VoiceNotePlayer src={audioUrl} initialDurationSeconds={durationSeconds} />
        )}

        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={() => onOpenChange(false)}
            className="min-h-11 sm:min-h-9"
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={!allRowsValid || isSubmitting}
            onClick={() => void handleConfirmAll()}
            className="min-h-11 gap-1.5 sm:min-h-9"
          >
            {isSubmitting ? (
              <>
                <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
                <span>Saving</span>
              </>
            ) : (
              <>
                <CheckIcon className="size-4" aria-hidden="true" />
                <span>
                  Save {rows.length} {rows.length === 1 ? "entry" : "entries"}
                </span>
              </>
            )}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
