import { useEffect, useId, useRef } from "react";
import { ArrowDownLeftIcon, ArrowUpRightIcon, TruckIcon, UsersIcon, XIcon } from "lucide-react";
import { CustomerAvatar } from "@/components/customer-avatar";
import { Button } from "@/components/ui/button";
import { formatINR } from "@/lib/format";
import type { Party } from "@/lib/validations/customer";

export interface CandidateOption {
  partyKind: "customer" | "supplier";
  party: Party;
}

interface CustomerDisambiguationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  partyKind?: "customer" | "supplier";
  candidates?: Party[];
  typedCandidates?: CandidateOption[];
  mode?: "transaction" | "search" | "reminder";
  query: string | null;
  onSelect: (party: Party, partyKind: "customer" | "supplier") => void;
}

export function CustomerDisambiguationDialog({
  open,
  onOpenChange,
  partyKind = "customer",
  candidates = [],
  typedCandidates,
  mode = "transaction",
  query,
  onSelect,
}: CustomerDisambiguationDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const isSearch = mode === "search";
  const isReminder = mode === "reminder";
  const items: CandidateOption[] =
    typedCandidates ?? candidates.map((party) => ({ partyKind, party }));
  const hasCustomers = items.some((item) => item.partyKind === "customer");
  const hasSuppliers = items.some((item) => item.partyKind === "supplier");
  const isMixed = hasCustomers && hasSuppliers;

  const heading = isSearch
    ? isMixed
      ? "Open match"
      : hasSuppliers && !hasCustomers
        ? "Open supplier"
        : "Open customer"
    : isReminder
      ? "Remind customer"
      : partyKind === "supplier"
        ? "Select supplier"
        : "Select customer";

  const subtitle = query
    ? isSearch
      ? `Multiple matches for ${query} — tap to open`
      : isReminder
        ? `Multiple matches for ${query} — tap to draft reminder`
        : `Multiple matches for ${query}`
    : isMixed
      ? "Multiple matching customers and suppliers"
      : partyKind === "supplier"
        ? "Multiple matching suppliers"
        : "Multiple matching customers";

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
    onOpenChange(false);
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleDialogClose}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-border bg-card p-0 text-card-foreground shadow-lg backdrop:bg-background/75 backdrop:backdrop-blur-xs"
    >
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <div className="min-w-0">
          <h1 id={titleId} className="font-sans text-lg font-bold tracking-tight">
            {heading}
          </h1>
          <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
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

      <div className="max-h-80 space-y-2 overflow-y-auto p-4">
        {items.map(({ party: candidate, partyKind: itemKind }) => {
          const isItemSupplier = itemKind === "supplier";
          const parsed = Number.parseFloat(candidate.outstanding_balance);
          const balanceNum = Number.isFinite(parsed) ? parsed : 0;
          const isPositive = balanceNum > 0;
          const isNegative = balanceNum < 0;
          const showGreenIncoming = isItemSupplier ? isNegative : isPositive;
          const showRedOutgoing = isItemSupplier ? isPositive : isNegative;

          return (
            <button
              key={`${itemKind}-${candidate.id}`}
              type="button"
              onClick={() => {
                onSelect(candidate, itemKind);
                onOpenChange(false);
              }}
              className="flex min-h-16 w-full items-center justify-between gap-3 rounded-xl border border-border bg-background p-3.5 text-left transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <CustomerAvatar name={candidate.name} photoFileId={candidate.photo_file_id} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate font-sans text-sm font-semibold text-foreground">
                      {candidate.name}
                    </p>
                    {isSearch && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-muted/60 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                        {isItemSupplier ? (
                          <TruckIcon className="size-2.5" aria-hidden="true" />
                        ) : (
                          <UsersIcon className="size-2.5" aria-hidden="true" />
                        )}
                        <span>{isItemSupplier ? "Supplier" : "Customer"}</span>
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {candidate.phone ?? candidate.aliases[0] ?? "No phone or alias"}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {showGreenIncoming && (
                  <ArrowDownLeftIcon className="size-4 text-primary" aria-hidden="true" />
                )}
                {showRedOutgoing && (
                  <ArrowUpRightIcon className="size-4 text-destructive" aria-hidden="true" />
                )}
                <span
                  className={`font-sans text-sm font-bold tabular-nums ${
                    showGreenIncoming
                      ? "text-primary"
                      : showRedOutgoing
                        ? "text-destructive"
                        : "text-muted-foreground"
                  }`}
                >
                  {formatINR(Math.abs(balanceNum))}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </dialog>
  );
}
