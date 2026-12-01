import { useId, useRef, useState } from "react";
import {
  AlertCircleIcon,
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  Loader2Icon,
  SearchIcon,
  TruckIcon,
  UsersIcon,
} from "lucide-react";
import { Link, useSearchParams } from "react-router";
import { AppShell } from "@/components/app-shell";
import { CustomerAvatar } from "@/components/customer-avatar";
import { NewPartyIcon } from "@/components/customer-form-dialog";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  VoiceWorkspaceActions,
  type VoiceWorkspaceActionsHandle,
} from "@/components/voice-workspace-actions";
import { useCustomers } from "@/hooks/use-customers";
import { useSuppliers } from "@/hooks/use-suppliers";
import { formatINR } from "@/lib/format";

interface PartyListViewProps {
  partyKind: "customer" | "supplier";
  showTabs?: boolean;
}

export function PartyListView({ partyKind, showTabs = false }: PartyListViewProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") === "supplier" ? "supplier" : partyKind;
  const [activeKind, setActiveKind] = useState<"customer" | "supplier">(initialTab);
  const [searchQuery, setSearchQuery] = useState("");
  const voiceActionsRef = useRef<VoiceWorkspaceActionsHandle>(null);

  const searchInputId = useId();
  const effectiveKind = showTabs ? activeKind : partyKind;
  const isSupplier = effectiveKind === "supplier";

  const customersQuery = useCustomers(
    effectiveKind === "customer" ? searchQuery : "",
    showTabs || !isSupplier,
  );
  const suppliersQuery = useSuppliers(
    effectiveKind === "supplier" ? searchQuery : "",
    showTabs || isSupplier,
  );

  const activeQuery = isSupplier ? suppliersQuery : customersQuery;
  const parties = activeQuery.data ?? [];

  const detailPrefix = isSupplier ? "/suppliers" : "/customers";

  return (
    <AppShell
      crumbs={[{ label: "Ledger" }]}
      actions={
        <Button
          type="button"
          onClick={() => voiceActionsRef.current?.openCreateDialog(effectiveKind)}
          className="h-10 gap-1.5 rounded-lg px-3.5 sm:h-8 sm:px-3"
        >
          <NewPartyIcon partyKind={effectiveKind} />
          <span>{isSupplier ? "New supplier" : "New customer"}</span>
        </Button>
      }
    >
      <div className="space-y-4 pb-20">
        {showTabs && (
          <Tabs
            value={activeKind}
            onValueChange={(value) => {
              if (value === "customer" || value === "supplier") {
                setActiveKind(value);
                setSearchQuery("");
                setSearchParams(value === "supplier" ? { tab: "supplier" } : {}, {
                  replace: true,
                });
              }
            }}
          >
            <TabsList
              aria-label="Ledger sections"
              className="grid h-auto! w-full grid-cols-2 gap-1.5 rounded-2xl border border-border bg-muted/50 p-1.5"
            >
              <TabsTrigger
                value="customer"
                className="min-h-11 justify-center gap-2 rounded-xl px-3.5 py-2 data-active:bg-card data-active:shadow-xs"
              >
                <UsersIcon className="size-4 shrink-0" aria-hidden="true" />
                <span className="text-sm font-semibold">Customers</span>
              </TabsTrigger>

              <TabsTrigger
                value="supplier"
                className="min-h-11 justify-center gap-2 rounded-xl px-3.5 py-2 data-active:bg-card data-active:shadow-xs"
              >
                <TruckIcon className="size-4 shrink-0" aria-hidden="true" />
                <span className="text-sm font-semibold">Suppliers</span>
              </TabsTrigger>
            </TabsList>
          </Tabs>
        )}

        <search>
          <form onSubmit={(e) => e.preventDefault()} className="relative">
            <label htmlFor={searchInputId} className="sr-only">
              {isSupplier
                ? "Search suppliers by name, alias, or phone"
                : "Search customers by name, alias, or phone"}
            </label>
            <SearchIcon
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              id={searchInputId}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="Search name, alias, or phone"
              className="min-h-12 w-full rounded-xl border border-input bg-card pr-4 pl-10 text-base text-foreground outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
            />
          </form>
        </search>

        {activeQuery.isLoading ? (
          <div className="flex min-h-40 items-center justify-center rounded-2xl border border-border bg-card p-6">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
              <span>{isSupplier ? "Loading suppliers" : "Loading customers"}</span>
            </div>
          </div>
        ) : activeQuery.isError ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card p-8 text-center">
            <AlertCircleIcon className="size-8 text-destructive" aria-hidden="true" />
            <div className="space-y-1">
              <h2 className="text-base font-semibold">
                {isSupplier ? "Could not load suppliers" : "Could not load customers"}
              </h2>
              <p className="text-sm text-muted-foreground">
                Please check your connection and try again.
              </p>
            </div>
            <Button onClick={() => activeQuery.refetch()} className="min-h-11 rounded-xl">
              Retry
            </Button>
          </div>
        ) : parties.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-card/50 p-8 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              {isSupplier ? (
                <TruckIcon className="size-6" aria-hidden="true" />
              ) : (
                <UsersIcon className="size-6" aria-hidden="true" />
              )}
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-semibold">
                {searchQuery.trim()
                  ? isSupplier
                    ? "No matching suppliers"
                    : "No matching customers"
                  : isSupplier
                    ? "No suppliers yet"
                    : "No customers yet"}
              </h2>
              <p className="max-w-sm text-sm text-muted-foreground">
                {searchQuery.trim()
                  ? "Try another name, alias, or phone number."
                  : isSupplier
                    ? "Add your first supplier to track stock credit and payments separately."
                    : "Add your first customer to start tracking katha credit and payments."}
              </p>
            </div>
            {!searchQuery.trim() && (
              <Button
                type="button"
                onClick={() => voiceActionsRef.current?.openCreateDialog(effectiveKind)}
                className="mt-1 min-h-11 gap-1.5 rounded-xl font-semibold"
              >
                <NewPartyIcon partyKind={effectiveKind} />
                <span>{isSupplier ? "Add supplier" : "Add customer"}</span>
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {parties.map((party) => {
              const parsed = Number.parseFloat(party.outstanding_balance);
              const balanceNum = Number.isFinite(parsed) ? parsed : 0;
              const isPositive = balanceNum > 0;
              const isNegative = balanceNum < 0;

              return (
                <Link
                  key={party.id}
                  to={`${detailPrefix}/${party.id}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-3.5 py-3 text-card-foreground shadow-xs transition-colors hover:bg-accent/60 focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <CustomerAvatar name={party.name} photoFileId={party.photo_file_id} size="lg" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-sans text-base font-semibold text-foreground">
                        {party.name}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {party.phone ?? party.aliases[0] ?? "No phone or alias"}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {!isSupplier && isPositive && (
                      <ArrowDownLeftIcon className="size-4 text-primary" aria-hidden="true" />
                    )}
                    {isSupplier && isPositive && (
                      <ArrowUpRightIcon className="size-4 text-destructive" aria-hidden="true" />
                    )}
                    {isNegative && (
                      <span
                        className={`font-sans text-base font-bold ${
                          isSupplier ? "text-primary" : "text-destructive"
                        }`}
                        aria-hidden="true"
                      >
                        -
                      </span>
                    )}
                    <p
                      className={`font-sans text-base font-bold tabular-nums ${
                        isPositive || isNegative ? "text-foreground" : "text-muted-foreground"
                      }`}
                    >
                      {formatINR(Math.abs(balanceNum))}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      <VoiceWorkspaceActions ref={voiceActionsRef} defaultCreateKind={effectiveKind} />
    </AppShell>
  );
}
