import { useState } from "react";
import {
  AlertCircleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  HistoryIcon,
  Loader2Icon,
  TruckIcon,
  UsersIcon,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { TransactionEntryRow } from "@/components/transaction-entry-row";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { VoiceWorkspaceActions } from "@/components/voice-workspace-actions";
import { useHistory } from "@/hooks/use-dashboard";

const PAGE_SIZE = 50;

type KindFilter = "all" | "customer" | "supplier";

export function HistoryPage() {
  const [kindFilter, setKindFilter] = useState<KindFilter>("all");
  const [page, setPage] = useState(0);

  const historyQuery = useHistory({
    partyKind: kindFilter === "all" ? undefined : kindFilter,
    limit: PAGE_SIZE + 1,
    offset: page * PAGE_SIZE,
  });

  const rawRows = historyQuery.data ?? [];
  const hasNext = rawRows.length > PAGE_SIZE;
  const rows = hasNext ? rawRows.slice(0, PAGE_SIZE) : rawRows;
  const rangeStart = page * PAGE_SIZE + 1;
  const rangeEnd = page * PAGE_SIZE + rows.length;
  const rangeLabel =
    rangeStart === rangeEnd
      ? page === 0 && !hasNext
        ? "Showing 1 entry"
        : `Showing entry ${rangeStart}`
      : `Showing ${rangeStart} to ${rangeEnd}`;

  function handleFilterChange(value: string) {
    if (value === "all" || value === "customer" || value === "supplier") {
      setKindFilter(value);
      setPage(0);
    }
  }

  const filterTabs = (
    <Tabs value={kindFilter} onValueChange={handleFilterChange}>
      <TabsList className="grid w-full grid-cols-3 sm:inline-flex sm:w-fit">
        <TabsTrigger value="all">All</TabsTrigger>
        <TabsTrigger value="customer" className="gap-1.5">
          <UsersIcon aria-hidden="true" />
          <span>Customers</span>
        </TabsTrigger>
        <TabsTrigger value="supplier" className="gap-1.5">
          <TruckIcon aria-hidden="true" />
          <span>Suppliers</span>
        </TabsTrigger>
      </TabsList>
    </Tabs>
  );

  return (
    <AppShell
      crumbs={[{ label: "Ledger", to: "/ledger" }, { label: "History" }]}
      actions={<div className="hidden sm:block">{filterTabs}</div>}
    >
      <div className="space-y-5 pb-20 sm:space-y-6">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-sans text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              History
            </h1>
            <p className="text-sm text-muted-foreground">
              Recent transactions across customers and suppliers
            </p>
          </div>
          {!historyQuery.isLoading && !historyQuery.isError && rows.length > 0 && (
            <p className="text-xs font-medium text-muted-foreground">{rangeLabel}</p>
          )}
        </div>

        <div className="sm:hidden">{filterTabs}</div>

        {historyQuery.isLoading ? (
          <div className="flex items-center justify-center rounded-2xl border border-border bg-card py-24">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2Icon className="size-4 animate-spin" />
              <span>Loading transaction history...</span>
            </div>
          </div>
        ) : historyQuery.isError ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 py-16 text-center">
            <AlertCircleIcon className="size-6 text-destructive" />
            <p className="text-sm font-medium text-foreground">
              Could not load transaction history right now.
            </p>
            <Button
              variant="outline"
              onClick={() => historyQuery.refetch()}
              className="h-10 px-4 sm:h-8 sm:px-3"
            >
              Try again
            </Button>
          </div>
        ) : rows.length === 0 ? (
          <Card className="rounded-2xl border border-border bg-card shadow-xs ring-0">
            <CardContent className="flex flex-col items-center justify-center gap-2 py-16 text-center">
              <div className="flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                <HistoryIcon className="size-5" aria-hidden="true" />
              </div>
              <p className="text-sm font-semibold text-foreground">No entries found</p>
              <p className="text-xs text-muted-foreground">
                {kindFilter === "all"
                  ? "Transactions recorded for customers and suppliers will appear here."
                  : `No ${kindFilter} transactions recorded yet.`}
              </p>
            </CardContent>
          </Card>
        ) : (
          <Card size="sm" className="rounded-2xl border border-border bg-card shadow-xs ring-0">
            <CardContent className="space-y-2.5 pt-4">
              {rows.map((tx) => (
                <TransactionEntryRow key={`${tx.party_kind}-${tx.id}`} tx={tx} />
              ))}

              {(page > 0 || hasNext) && (
                <div className="flex items-center justify-between border-t border-border pt-3">
                  <Button
                    variant="outline"
                    disabled={page === 0 || historyQuery.isFetching}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    className="h-10 px-3.5 sm:h-8 sm:px-3"
                  >
                    <ChevronLeftIcon className="size-4" aria-hidden="true" />
                    <span>Previous</span>
                  </Button>
                  <span className="text-xs font-medium text-muted-foreground">Page {page + 1}</span>
                  <Button
                    variant="outline"
                    disabled={!hasNext || historyQuery.isFetching}
                    onClick={() => setPage((p) => p + 1)}
                    className="h-10 px-3.5 sm:h-8 sm:px-3"
                  >
                    <span>Next</span>
                    <ChevronRightIcon className="size-4" aria-hidden="true" />
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      <VoiceWorkspaceActions />
    </AppShell>
  );
}
