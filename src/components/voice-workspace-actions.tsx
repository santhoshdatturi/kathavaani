import { useImperativeHandle, useState, type Ref } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { BatchVoiceReviewDialog } from "@/components/batch-voice-review-dialog";
import {
  CustomerDisambiguationDialog,
  type CandidateOption,
} from "@/components/customer-disambiguation-dialog";
import { CustomerFormDialog } from "@/components/customer-form-dialog";
import { FloatingVoiceButton, type VoiceResultPayload } from "@/components/floating-voice-button";
import { PaymentReminderDialog } from "@/components/payment-reminder-dialog";
import { TransactionFormDialog } from "@/components/transaction-form-dialog";
import { useApi } from "@/hooks/use-api";
import { getSafeErrorMessage } from "@/lib/toast";
import type { Party } from "@/lib/validations/customer";
import type { LedgerTransactionType } from "@/lib/validations/transaction";
import type { VoiceBatchItem, VoiceReminderPayload } from "@/lib/validations/voice";

export interface VoiceWorkspaceActionsHandle {
  openCreateDialog: (
    targetKind: "customer" | "supplier",
    prefill?: { name?: string | null; phone?: string | null; aliases_text?: string | null },
  ) => void;
}

interface VoiceWorkspaceActionsProps {
  defaultCreateKind?: "customer" | "supplier";
  ref?: Ref<VoiceWorkspaceActionsHandle>;
}

export function VoiceWorkspaceActions({
  defaultCreateKind = "customer",
  ref,
}: VoiceWorkspaceActionsProps) {
  const navigate = useNavigate();
  const api = useApi();

  const [createDialogState, setCreateDialogState] = useState<{
    open: boolean;
    partyKind: "customer" | "supplier";
    initialName: string;
    initialPhone: string;
    initialAliasesText: string;
  }>({
    open: false,
    partyKind: defaultCreateKind,
    initialName: "",
    initialPhone: "",
    initialAliasesText: "",
  });

  const [pendingVoice, setPendingVoice] = useState<{
    partyKind: "customer" | "supplier";
    candidates: Party[];
    query: string | null;
    defaultType: LedgerTransactionType;
    amount: string | null;
    audioBlob: Blob;
    audioUrl: string;
    durationSeconds: number;
  } | null>(null);
  const [pendingSearch, setPendingSearch] = useState<{
    query: string | null;
    items: CandidateOption[];
  } | null>(null);
  const [isDisambigOpen, setIsDisambigOpen] = useState(false);

  const [txDialogState, setTxDialogState] = useState<{
    open: boolean;
    partyKind: "customer" | "supplier";
    party: Party | null;
    defaultType: LedgerTransactionType;
    initialAmount?: string;
    initialAudioBlob?: Blob | null;
    initialAudioUrl?: string | null;
    initialAudioDurationSeconds?: number;
  }>({ open: false, partyKind: defaultCreateKind, party: null, defaultType: "credit_given" });

  const [batchDialogState, setBatchDialogState] = useState<{
    batchKey: number;
    open: boolean;
    items: VoiceBatchItem[];
    audioBlob: Blob | null;
    audioUrl: string | null;
    durationSeconds: number;
  }>({
    batchKey: 0,
    open: false,
    items: [],
    audioBlob: null,
    audioUrl: null,
    durationSeconds: 0,
  });

  const [pendingReminder, setPendingReminder] = useState<{
    query: string | null;
    tone: "polite" | "firm";
    candidates: Party[];
  } | null>(null);

  const [reminderDialogState, setReminderDialogState] = useState<{
    reminderKey: number;
    open: boolean;
    payload: VoiceReminderPayload | null;
  }>({
    reminderKey: 0,
    open: false,
    payload: null,
  });

  function openCreateDialog(
    targetKind: "customer" | "supplier",
    prefill?: { name?: string | null; phone?: string | null; aliases_text?: string | null },
  ) {
    setCreateDialogState({
      open: true,
      partyKind: targetKind,
      initialName: prefill?.name ?? "",
      initialPhone: prefill?.phone ?? "",
      initialAliasesText: prefill?.aliases_text ?? "",
    });
  }

  useImperativeHandle(ref, () => ({
    openCreateDialog,
  }));

  function openTransactionDialog(params: {
    targetKind: "customer" | "supplier";
    party: Party;
    defaultType: LedgerTransactionType;
    amount: string | null;
    audioBlob: Blob;
    audioUrl: string;
    durationSeconds: number;
  }) {
    setTxDialogState({
      open: true,
      partyKind: params.targetKind,
      party: params.party,
      defaultType: params.defaultType,
      initialAmount: params.amount ?? "",
      initialAudioBlob: params.audioBlob,
      initialAudioUrl: params.audioUrl,
      initialAudioDurationSeconds: params.durationSeconds,
    });
  }

  function handleVoiceExtracted(payload: VoiceResultPayload) {
    if (payload.action === "payment_request") {
      if (payload.reminder && payload.reminder.entries.length > 0) {
        setReminderDialogState((prev) => ({
          reminderKey: prev.reminderKey + 1,
          open: true,
          payload: payload.reminder,
        }));
        return;
      }
      if (
        payload.customerResolution?.status === "ambiguous" &&
        payload.customerResolution.candidates.length > 0
      ) {
        setPendingVoice(null);
        setPendingSearch(null);
        setPendingReminder({
          query: payload.partyQuery,
          tone: payload.reminder?.tone ?? "polite",
          candidates: payload.customerResolution.candidates,
        });
        setIsDisambigOpen(true);
      }
      return;
    }

    if (payload.action === "batch" && payload.batchItems.length > 0) {
      setBatchDialogState((prev) => ({
        batchKey: prev.batchKey + 1,
        open: true,
        items: payload.batchItems,
        audioBlob: payload.audioBlob,
        audioUrl: payload.audioUrl,
        durationSeconds: payload.durationSeconds,
      }));
      return;
    }

    if (
      payload.action === "search_customer" ||
      payload.action === "search_supplier" ||
      payload.action === "search_party"
    ) {
      const items: CandidateOption[] = [];
      if (payload.customerResolution?.customer) {
        items.push({ partyKind: "customer", party: payload.customerResolution.customer });
      } else if (payload.customerResolution?.candidates.length) {
        for (const c of payload.customerResolution.candidates) {
          items.push({ partyKind: "customer", party: c });
        }
      }
      if (payload.supplierResolution?.supplier) {
        items.push({ partyKind: "supplier", party: payload.supplierResolution.supplier });
      } else if (payload.supplierResolution?.candidates.length) {
        for (const s of payload.supplierResolution.candidates) {
          items.push({ partyKind: "supplier", party: s });
        }
      }

      const [only] = items;
      if (items.length === 1 && only) {
        void navigate(
          `/${only.partyKind === "supplier" ? "suppliers" : "customers"}/${only.party.id}`,
        );
        return;
      }
      if (items.length > 1) {
        setPendingVoice(null);
        setPendingSearch({ query: payload.partyQuery, items });
        setIsDisambigOpen(true);
      }
      return;
    }

    if (
      payload.action === "create_customer" ||
      payload.action === "create_supplier" ||
      payload.action === "create_party"
    ) {
      const targetKind: "customer" | "supplier" =
        payload.action === "create_supplier"
          ? "supplier"
          : payload.action === "create_customer"
            ? "customer"
            : defaultCreateKind;
      openCreateDialog(targetKind, payload.partyDetails ?? undefined);
      return;
    }

    if (payload.action === "supplier_transaction") {
      const res = payload.supplierResolution;
      const defaultType: LedgerTransactionType = payload.supplierType ?? "credit_received";

      if (res?.status === "matched" && res.supplier) {
        openTransactionDialog({
          targetKind: "supplier",
          party: res.supplier,
          defaultType,
          amount: payload.supplierAmount,
          audioBlob: payload.audioBlob,
          audioUrl: payload.audioUrl,
          durationSeconds: payload.durationSeconds,
        });
        return;
      }
      if (res?.status === "ambiguous" && res.candidates.length > 0) {
        setPendingSearch(null);
        setPendingVoice({
          partyKind: "supplier",
          candidates: res.candidates,
          query: payload.partyQuery,
          defaultType,
          amount: payload.supplierAmount,
          audioBlob: payload.audioBlob,
          audioUrl: payload.audioUrl,
          durationSeconds: payload.durationSeconds,
        });
        setIsDisambigOpen(true);
      }
      return;
    }

    if (payload.action !== "customer_transaction") {
      return;
    }

    const res = payload.customerResolution;
    const defaultType: LedgerTransactionType = payload.customerType ?? "credit_given";

    if (res?.status === "matched" && res.customer) {
      openTransactionDialog({
        targetKind: "customer",
        party: res.customer,
        defaultType,
        amount: payload.customerAmount,
        audioBlob: payload.audioBlob,
        audioUrl: payload.audioUrl,
        durationSeconds: payload.durationSeconds,
      });
      return;
    }
    if (res?.status === "ambiguous" && res.candidates.length > 0) {
      setPendingSearch(null);
      setPendingVoice({
        partyKind: "customer",
        candidates: res.candidates,
        query: payload.partyQuery,
        defaultType,
        amount: payload.customerAmount,
        audioBlob: payload.audioBlob,
        audioUrl: payload.audioUrl,
        durationSeconds: payload.durationSeconds,
      });
      setIsDisambigOpen(true);
    }
  }

  return (
    <>
      <CustomerFormDialog
        open={createDialogState.open}
        onOpenChange={(open) => setCreateDialogState((prev) => ({ ...prev, open }))}
        partyKind={createDialogState.partyKind}
        initialName={createDialogState.initialName}
        initialPhone={createDialogState.initialPhone}
        initialAliasesText={createDialogState.initialAliasesText}
      />

      <CustomerDisambiguationDialog
        open={isDisambigOpen}
        onOpenChange={(open) => {
          setIsDisambigOpen(open);
          if (!open) {
            setPendingSearch(null);
            setPendingReminder(null);
          }
        }}
        partyKind={pendingReminder ? "customer" : (pendingVoice?.partyKind ?? "customer")}
        candidates={pendingReminder ? pendingReminder.candidates : (pendingVoice?.candidates ?? [])}
        typedCandidates={pendingSearch?.items}
        mode={pendingSearch ? "search" : pendingReminder ? "reminder" : "transaction"}
        query={
          pendingSearch
            ? pendingSearch.query
            : pendingReminder
              ? pendingReminder.query
              : (pendingVoice?.query ?? null)
        }
        onSelect={(party, selectedKind) => {
          if (pendingReminder) {
            const tone = pendingReminder.tone;
            const bal = Number.parseFloat(party.outstanding_balance) || 0;
            if (bal <= 0) {
              toast.error(`${party.name} has no pending dues.`);
              return;
            }
            void api
              .draftReminders({ customerIds: [party.id], tone })
              .then((drafted) => {
                setReminderDialogState((prev) => ({
                  reminderKey: prev.reminderKey + 1,
                  open: true,
                  payload: drafted,
                }));
              })
              .catch((error: unknown) => {
                toast.error(getSafeErrorMessage(error));
              });
            return;
          }
          if (pendingSearch) {
            void navigate(
              `/${selectedKind === "supplier" ? "suppliers" : "customers"}/${party.id}`,
            );
            return;
          }
          if (pendingVoice) {
            openTransactionDialog({
              targetKind: pendingVoice.partyKind,
              party,
              defaultType: pendingVoice.defaultType,
              amount: pendingVoice.amount,
              audioBlob: pendingVoice.audioBlob,
              audioUrl: pendingVoice.audioUrl,
              durationSeconds: pendingVoice.durationSeconds,
            });
          }
        }}
      />

      {txDialogState.party && (
        <TransactionFormDialog
          open={txDialogState.open}
          onOpenChange={(open) => setTxDialogState((prev) => ({ ...prev, open }))}
          partyKind={txDialogState.partyKind}
          customerId={txDialogState.party.id}
          customerName={txDialogState.party.name}
          customerPhotoFileId={txDialogState.party.photo_file_id}
          defaultType={txDialogState.defaultType}
          initialAmount={txDialogState.initialAmount}
          initialAudioBlob={txDialogState.initialAudioBlob}
          initialAudioUrl={txDialogState.initialAudioUrl}
          initialAudioDurationSeconds={txDialogState.initialAudioDurationSeconds}
        />
      )}

      {batchDialogState.open && (
        <BatchVoiceReviewDialog
          key={batchDialogState.batchKey}
          open={batchDialogState.open}
          onOpenChange={(open) => setBatchDialogState((prev) => ({ ...prev, open }))}
          items={batchDialogState.items}
          defaultCreateKind={defaultCreateKind}
          audioBlob={batchDialogState.audioBlob}
          audioUrl={batchDialogState.audioUrl}
          durationSeconds={batchDialogState.durationSeconds}
        />
      )}

      {reminderDialogState.open && reminderDialogState.payload && (
        <PaymentReminderDialog
          key={reminderDialogState.reminderKey}
          open={reminderDialogState.open}
          onOpenChange={(open) => setReminderDialogState((prev) => ({ ...prev, open }))}
          initialPayload={reminderDialogState.payload}
        />
      )}

      <FloatingVoiceButton
        disabled={
          createDialogState.open ||
          isDisambigOpen ||
          txDialogState.open ||
          batchDialogState.open ||
          reminderDialogState.open
        }
        onVoiceExtracted={handleVoiceExtracted}
      />
    </>
  );
}
