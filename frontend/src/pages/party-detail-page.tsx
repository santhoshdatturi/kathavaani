import { useEffect, useId, useRef, useState } from "react";
import {
  AlertCircleIcon,
  ArchiveIcon,
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  BellRingIcon,
  Loader2Icon,
  PencilIcon,
  PhoneIcon,
  ReceiptTextIcon,
} from "lucide-react";
import { useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { CustomerAvatar } from "@/components/customer-avatar";
import { CustomerFormDialog } from "@/components/customer-form-dialog";
import {
  FloatingVoiceButton,
  type VoiceExtractionPayload,
} from "@/components/floating-voice-button";
import { PaymentReminderDialog } from "@/components/payment-reminder-dialog";
import { TransactionFormDialog } from "@/components/transaction-form-dialog";
import { Button } from "@/components/ui/button";
import { VoiceNotePlayer } from "@/components/voice-note-player";
import { useApi } from "@/hooks/use-api";
import { useArchiveCustomer, useCustomer } from "@/hooks/use-customers";
import { useArchiveSupplier, useSupplier } from "@/hooks/use-suppliers";
import { useCustomerTransactions, useSupplierTransactions } from "@/hooks/use-transactions";
import { formatINR } from "@/lib/format";
import { getSafeErrorMessage } from "@/lib/toast";
import type { LedgerTransactionType } from "@/lib/validations/transaction";
import type { VoiceReminderPayload } from "@/lib/validations/voice";

const dateTimeFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});

interface PartyDetailPageProps {
  partyKind: "customer" | "supplier";
}

export function PartyDetailPage({ partyKind }: PartyDetailPageProps) {
  const { customerId, supplierId } = useParams();
  const isSupplier = partyKind === "supplier";
  const partyId = isSupplier ? supplierId : customerId;
  const navigate = useNavigate();
  const api = useApi();

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isArchiveOpen, setIsArchiveOpen] = useState(false);
  const [isDraftingReminder, setIsDraftingReminder] = useState(false);
  const [reminderDialogState, setReminderDialogState] = useState<{
    key: number;
    open: boolean;
    payload: VoiceReminderPayload | null;
  }>({ key: 0, open: false, payload: null });
  const [txDialogState, setTxDialogState] = useState<{
    open: boolean;
    defaultType: LedgerTransactionType;
    initialAmount?: string;
    initialAudioBlob?: Blob | null;
    initialAudioUrl?: string | null;
    initialAudioDurationSeconds?: number;
  }>({
    open: false,
    defaultType: isSupplier ? "credit_received" : "credit_given",
  });

  const archiveDialogRef = useRef<HTMLDialogElement>(null);
  const archiveTitleId = useId();

  const customerQuery = useCustomer(isSupplier ? undefined : partyId);
  const supplierQuery = useSupplier(isSupplier ? partyId : undefined);
  const partyQuery = isSupplier ? supplierQuery : customerQuery;
  const party = partyQuery.data;

  const customerTxQuery = useCustomerTransactions(isSupplier ? undefined : partyId);
  const supplierTxQuery = useSupplierTransactions(isSupplier ? partyId : undefined);
  const txQuery = isSupplier ? supplierTxQuery : customerTxQuery;
  const transactions = txQuery.data ?? [];

  const archiveCustomer = useArchiveCustomer();
  const archiveSupplier = useArchiveSupplier();
  const activeArchive = isSupplier ? archiveSupplier : archiveCustomer;

  function handleVoiceExtracted(payload: VoiceExtractionPayload) {
    if (payload.action === "payment_request" && payload.reminder) {
      setReminderDialogState((prev) => ({
        key: prev.key + 1,
        open: true,
        payload: payload.reminder ?? null,
      }));
      return;
    }
    setTxDialogState({
      open: true,
      defaultType: payload.type ?? (isSupplier ? "credit_received" : "credit_given"),
      initialAmount: payload.amount ?? "",
      initialAudioBlob: payload.audioBlob,
      initialAudioUrl: payload.audioUrl,
      initialAudioDurationSeconds: payload.durationSeconds,
    });
  }

  async function handleOpenReminder() {
    if (!partyId || isSupplier || isDraftingReminder) {
      return;
    }
    setIsDraftingReminder(true);
    try {
      const drafted = await api.draftReminders({
        customerIds: [partyId],
        amountMode: "full",
      });
      if (drafted.entries.length === 0) {
        toast.error("No pending dues to remind for this customer.");
        return;
      }
      setReminderDialogState((prev) => ({
        key: prev.key + 1,
        open: true,
        payload: drafted,
      }));
    } catch (error: unknown) {
      toast.error(getSafeErrorMessage(error));
    } finally {
      setIsDraftingReminder(false);
    }
  }

  useEffect(() => {
    const dialog = archiveDialogRef.current;
    if (!dialog) {
      return;
    }
    if (isArchiveOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isArchiveOpen && dialog.open) {
      dialog.close();
    }
  }, [isArchiveOpen]);

  function handleArchiveDialogClose() {
    const dialog = archiveDialogRef.current;
    if (dialog) {
      dialog.returnValue = "";
    }
    setIsArchiveOpen(false);
  }

  function handleConfirmArchive() {
    if (!partyId) {
      return;
    }
    activeArchive.mutate(partyId, {
      onSuccess: () => {
        archiveDialogRef.current?.close();
        setIsArchiveOpen(false);
        toast.success(isSupplier ? "Supplier archived" : "Customer archived");
        void navigate(isSupplier ? "/ledger?tab=supplier" : "/ledger");
      },
    });
  }

  const rootCrumb = {
    label: "Ledger",
    to: isSupplier ? "/ledger?tab=supplier" : "/ledger",
  };

  if (partyQuery.isLoading) {
    return (
      <AppShell crumbs={[rootCrumb, { label: isSupplier ? "Supplier" : "Customer" }]}>
        <div className="flex min-h-48 items-center justify-center rounded-2xl border border-border bg-card p-6">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
            <span>{isSupplier ? "Loading supplier" : "Loading customer"}</span>
          </div>
        </div>
      </AppShell>
    );
  }

  if (partyQuery.isError || !party) {
    return (
      <AppShell crumbs={[rootCrumb, { label: isSupplier ? "Supplier" : "Customer" }]}>
        <div className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-2xl border border-border bg-card p-8 text-center">
          <AlertCircleIcon className="size-8 text-destructive" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="text-base font-semibold">
              {isSupplier ? "Supplier not found" : "Customer not found"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {isSupplier
                ? "This supplier profile could not be loaded."
                : "This customer profile could not be loaded."}
            </p>
          </div>
          <Button onClick={() => partyQuery.refetch()} className="min-h-11 rounded-xl">
            Retry
          </Button>
        </div>
      </AppShell>
    );
  }

  const parsed = Number.parseFloat(party.outstanding_balance);
  const balanceNum = Number.isFinite(parsed) ? parsed : 0;
  const isPositive = balanceNum > 0;
  const isNegative = balanceNum < 0;

  return (
    <AppShell
      crumbs={[rootCrumb, { label: party.name }]}
      actions={
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setIsEditOpen(true)}
            className="h-10 gap-1.5 rounded-lg px-3 sm:h-8"
          >
            <PencilIcon className="size-3.5" aria-hidden="true" />
            <span>Edit</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => setIsArchiveOpen(true)}
            className="h-10 min-w-10 gap-1.5 rounded-lg px-3 text-destructive hover:text-destructive sm:h-8 sm:min-w-0"
          >
            <ArchiveIcon className="size-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Archive</span>
          </Button>
        </div>
      }
    >
      <div className="space-y-5 pb-20">
        <div className="rounded-2xl border border-border bg-card px-3.5 py-3 text-card-foreground shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <CustomerAvatar
                name={party.name}
                photoFileId={party.photo_file_id}
                size="lg"
                partyKindBadge={partyKind}
              />
              <div className="min-w-0 space-y-1">
                <h1 className="truncate font-sans text-xl font-bold tracking-tight sm:text-2xl">
                  {party.name}
                </h1>
                {party.phone && (
                  <p className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                    <PhoneIcon className="size-3.5" aria-hidden="true" />
                    <span>{party.phone}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="text-left sm:text-right">
              <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                {isNegative ? "Advance" : isSupplier ? "To pay" : "To collect"}
              </p>
              <div className="mt-0.5 flex items-center justify-start gap-1.5 sm:justify-end">
                {!isSupplier && isPositive && (
                  <ArrowDownLeftIcon className="size-5 text-primary" aria-hidden="true" />
                )}
                {isSupplier && isPositive && (
                  <ArrowUpRightIcon className="size-5 text-destructive" aria-hidden="true" />
                )}
                {isNegative && (
                  <span
                    className={`font-sans text-2xl font-bold ${
                      isSupplier ? "text-primary" : "text-destructive"
                    }`}
                    aria-hidden="true"
                  >
                    -
                  </span>
                )}
                <p
                  className={`font-sans text-2xl font-bold tracking-tight tabular-nums ${
                    isPositive || isNegative ? "text-foreground" : "text-muted-foreground"
                  }`}
                >
                  {formatINR(Math.abs(balanceNum))}
                </p>
              </div>
            </div>
          </div>

          {party.aliases.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
              {party.aliases.map((alias) => (
                <span
                  key={alias}
                  className="inline-flex items-center rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-foreground"
                >
                  {alias}
                </span>
              ))}
            </div>
          )}

          <div className="mt-4 flex items-center gap-2 border-t border-border pt-3.5 sm:gap-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                setTxDialogState({
                  open: true,
                  defaultType: isSupplier ? "credit_received" : "credit_given",
                })
              }
              className="min-h-11 min-w-0 flex-1 gap-1.5 rounded-xl px-2.5 text-xs font-semibold sm:min-h-12 sm:gap-2 sm:px-4 sm:text-sm"
            >
              <ArrowUpRightIcon className="size-4 shrink-0 text-destructive" aria-hidden="true" />
              <span className="truncate">{isSupplier ? "Add credit owed" : "Add credit"}</span>
            </Button>

            {!isSupplier && isPositive && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={isDraftingReminder}
                aria-label="Send payment reminder"
                title="Send payment reminder"
                onClick={() => void handleOpenReminder()}
                className="size-11 shrink-0 rounded-xl border-primary/30 bg-primary/5 text-primary hover:bg-primary/10 hover:text-primary sm:size-12"
              >
                {isDraftingReminder ? (
                  <Loader2Icon className="size-5 animate-spin" aria-hidden="true" />
                ) : (
                  <BellRingIcon className="size-5" aria-hidden="true" />
                )}
              </Button>
            )}

            <Button
              type="button"
              onClick={() =>
                setTxDialogState({
                  open: true,
                  defaultType: isSupplier ? "payment_made" : "payment_received",
                })
              }
              className="min-h-11 min-w-0 flex-1 gap-1.5 rounded-xl px-2.5 text-xs font-semibold sm:min-h-12 sm:gap-2 sm:px-4 sm:text-sm"
            >
              <ArrowDownLeftIcon className="size-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Record payment</span>
            </Button>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card px-3.5 py-3 text-card-foreground shadow-xs">
          <div className="flex items-center gap-2">
            <ReceiptTextIcon className="size-4" aria-hidden="true" />
            <h2 className="font-sans text-base font-semibold">Transactions</h2>
          </div>

          {txQuery.isLoading ? (
            <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
              <span>Loading transactions</span>
            </div>
          ) : transactions.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">No transactions recorded yet.</p>
          ) : (
            <div className="mt-4 divide-y divide-border">
              {transactions.map((tx) => {
                const isCreditSide = tx.type === "credit_given" || tx.type === "credit_received";
                const label =
                  tx.type === "credit_given"
                    ? "Credit given"
                    : tx.type === "payment_received"
                      ? "Payment received"
                      : tx.type === "credit_received"
                        ? "Credit owed"
                        : "Payment made";

                return (
                  <div key={tx.id} className="flex items-start justify-between gap-3 py-3.5">
                    <div className="flex min-w-0 items-start gap-3">
                      <div
                        className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full ${
                          isCreditSide
                            ? "bg-destructive/10 text-destructive"
                            : "bg-primary/10 text-primary"
                        }`}
                      >
                        {isCreditSide ? (
                          <ArrowUpRightIcon className="size-4" aria-hidden="true" />
                        ) : (
                          <ArrowDownLeftIcon className="size-4" aria-hidden="true" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground">{label}</p>
                        {tx.note && (
                          <p className="mt-0.5 wrap-break-word text-xs text-muted-foreground">
                            {tx.note}
                          </p>
                        )}
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          {dateTimeFormatter.format(new Date(tx.created_at))}
                        </p>
                        {tx.audio_file_id && (
                          <VoiceNotePlayer fileId={tx.audio_file_id} className="mt-2" />
                        )}
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <p
                        className={`font-sans text-sm font-bold tabular-nums ${
                          isCreditSide ? "text-destructive" : "text-primary"
                        }`}
                      >
                        {formatINR(tx.amount)}
                      </p>
                      <p className="mt-0.5 font-sans text-[11px] font-medium tabular-nums text-muted-foreground">
                        Bal {formatINR(tx.balance_after)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <CustomerFormDialog
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        partyKind={partyKind}
        customer={party}
      />

      <TransactionFormDialog
        open={txDialogState.open}
        onOpenChange={(open) => setTxDialogState((prev) => ({ ...prev, open }))}
        partyKind={partyKind}
        customerId={party.id}
        customerName={party.name}
        customerPhotoFileId={party.photo_file_id}
        defaultType={txDialogState.defaultType}
        initialAmount={txDialogState.initialAmount}
        initialAudioBlob={txDialogState.initialAudioBlob}
        initialAudioUrl={txDialogState.initialAudioUrl}
        initialAudioDurationSeconds={txDialogState.initialAudioDurationSeconds}
      />

      {reminderDialogState.open && reminderDialogState.payload && (
        <PaymentReminderDialog
          key={reminderDialogState.key}
          open={reminderDialogState.open}
          onOpenChange={(open) => setReminderDialogState((prev) => ({ ...prev, open }))}
          initialPayload={reminderDialogState.payload}
        />
      )}

      <FloatingVoiceButton
        partyKind={partyKind}
        customerId={party.id}
        disabled={txDialogState.open || isEditOpen || isArchiveOpen || reminderDialogState.open}
        onExtracted={handleVoiceExtracted}
      />

      <dialog
        ref={archiveDialogRef}
        aria-labelledby={archiveTitleId}
        onClose={handleArchiveDialogClose}
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-lg backdrop:bg-background/75 backdrop:backdrop-blur-xs"
      >
        <h1 id={archiveTitleId} className="font-sans text-lg font-bold tracking-tight">
          Archive {party.name}?
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          This hides the {isSupplier ? "supplier" : "customer"} from active search while keeping
          their balance and history intact.
        </p>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            autoFocus
            className="min-h-11 rounded-xl"
            onClick={() => setIsArchiveOpen(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={activeArchive.isPending}
            onClick={handleConfirmArchive}
            className="min-h-11 rounded-xl font-semibold"
          >
            {activeArchive.isPending ? (
              <>
                <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
                <span>Archiving</span>
              </>
            ) : isSupplier ? (
              "Archive supplier"
            ) : (
              "Archive customer"
            )}
          </Button>
        </div>
      </dialog>
    </AppShell>
  );
}
