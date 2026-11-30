import { ArrowDownLeftIcon, ArrowUpRightIcon } from "lucide-react";
import { Link } from "react-router";
import { CustomerAvatar } from "@/components/customer-avatar";
import { formatINR } from "@/lib/format";
import type { DashboardRecentTransaction } from "@/lib/validations/dashboard";

const recentTimeFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});

function parseAmount(value: string): number {
  const n = Number.parseFloat(value);
  return Number.isFinite(n) ? n : 0;
}

export function TransactionEntryRow({ tx }: { tx: DashboardRecentTransaction }) {
  const isSupplier = tx.party_kind === "supplier";
  const isCredit = tx.type === "credit_given" || tx.type === "credit_received";
  const amountNum = parseAmount(tx.amount);
  const linkPath = isSupplier ? `/suppliers/${tx.party_id}` : `/customers/${tx.party_id}`;
  const formattedTime = recentTimeFormatter.format(new Date(tx.created_at));
  const trimmedNote = tx.note?.trim();

  return (
    <Link
      to={linkPath}
      className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background/50 px-3.5 py-3 transition-colors hover:bg-accent/60"
    >
      <div className="flex min-w-0 items-center gap-3">
        <CustomerAvatar
          name={tx.party_name}
          photoFileId={tx.party_photo_file_id}
          size="lg"
          partyKindBadge={tx.party_kind}
        />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">{tx.party_name}</p>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {formattedTime}
            {trimmedNote ? ` · ${trimmedNote}` : ""}
          </p>
        </div>
      </div>

      <span
        className={`inline-flex shrink-0 items-center gap-1 font-sans text-sm font-bold tabular-nums ${
          isCredit ? "text-destructive" : "text-primary"
        }`}
      >
        {isCredit ? (
          <ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
        ) : (
          <ArrowDownLeftIcon className="size-3.5" aria-hidden="true" />
        )}
        <span>{formatINR(amountNum)}</span>
      </span>
    </Link>
  );
}
