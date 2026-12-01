import { useState } from "react";
import { ArrowDownLeftIcon, ArrowUpRightIcon, TruckIcon, UsersIcon } from "lucide-react";
import { formatINR } from "@/lib/format";
import { cn } from "@/lib/utils";

type LedgerTab = "customer" | "supplier";

interface PartyRowSample {
  id: string;
  name: string;
  avatarSrc: string;
  lastActivity: string;
  balance: number;
}

const CUSTOMER_ROWS: ReadonlyArray<PartyRowSample> = [
  {
    id: "cust-1",
    name: "Ramesh Kumar",
    avatarSrc: "/demo/demo-customer.jpg",
    lastActivity: "1 Dec, 9:41 am",
    balance: 1700,
  },
  {
    id: "cust-2",
    name: "Anita Devi",
    avatarSrc: "/demo/demo-customer-2.jpg",
    lastActivity: "30 Nov, 6:20 pm",
    balance: 3450,
  },
  {
    id: "cust-3",
    name: "Suresh Babu",
    avatarSrc: "/demo/demo-customer-3.jpg",
    lastActivity: "29 Nov, 11:05 am",
    balance: 1200,
  },
  {
    id: "cust-4",
    name: "Kiran Reddy",
    avatarSrc: "/demo/demo-customer-4.jpg",
    lastActivity: "28 Nov, 4:45 pm",
    balance: 950,
  },
  {
    id: "cust-5",
    name: "Lakshmi Rao",
    avatarSrc: "/demo/demo-customer-5.jpg",
    lastActivity: "27 Nov, 10:15 am",
    balance: 2150,
  },
];

const SUPPLIER_ROWS: ReadonlyArray<PartyRowSample> = [
  {
    id: "supp-1",
    name: "Balaji Traders",
    avatarSrc: "/demo/demo-supplier.jpg",
    lastActivity: "1 Dec, 9:41 am",
    balance: 6400,
  },
  {
    id: "supp-2",
    name: "Sri Lakshmi Mills",
    avatarSrc: "/demo/demo-supplier-2.jpg",
    lastActivity: "30 Nov, 4:10 pm",
    balance: 4200,
  },
  {
    id: "supp-3",
    name: "Deccan Oil & Grains",
    avatarSrc: "/demo/demo-supplier-3.jpg",
    lastActivity: "29 Nov, 2:30 pm",
    balance: 3100,
  },
  {
    id: "supp-4",
    name: "Meena Distributors",
    avatarSrc: "/demo/demo-supplier-4.jpg",
    lastActivity: "28 Nov, 12:15 pm",
    balance: 1850,
  },
  {
    id: "supp-5",
    name: "Annapurna Spice Depot",
    avatarSrc: "/demo/demo-supplier-5.jpg",
    lastActivity: "26 Nov, 5:50 pm",
    balance: 2750,
  },
];

export function HomeLedgerSection() {
  const [activeTab, setActiveTab] = useState<LedgerTab>("customer");
  const isSupplier = activeTab === "supplier";
  const rows = isSupplier ? SUPPLIER_ROWS : CUSTOMER_ROWS;
  const totalBalance = rows.reduce((sum, row) => sum + row.balance, 0);

  return (
    <section className="border-t border-border/70 py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left column: interactive ledger preview */}
          <div className="order-2 min-w-0 lg:order-1 lg:col-span-6">
            <div className="space-y-4 rounded-2xl bg-muted/35 p-4 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div
                  role="tablist"
                  aria-label="Ledger view"
                  className="inline-flex rounded-xl border border-border bg-muted/80 p-1"
                >
                  {(
                    [
                      { key: "customer", label: "Customers", icon: UsersIcon },
                      { key: "supplier", label: "Suppliers", icon: TruckIcon },
                    ] as const
                  ).map((item) => {
                    const Icon = item.icon;
                    const isSelected = activeTab === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={(event) => {
                          if (event.detail > 0) {
                            event.currentTarget.blur();
                          }
                          setActiveTab(item.key);
                        }}
                        className={cn(
                          "inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors sm:min-h-8",
                          isSelected
                            ? "bg-card text-foreground shadow-xs"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        <Icon className="size-3.5" aria-hidden="true" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="text-right">
                  <p className="font-sans text-[11px] font-medium text-muted-foreground">
                    {isSupplier ? "You will give" : "You will get"}
                  </p>
                  <p
                    className={cn(
                      "inline-flex items-center gap-1 font-sans text-lg font-bold tracking-tight tabular-nums",
                      isSupplier ? "text-destructive" : "text-primary",
                    )}
                  >
                    {isSupplier ? (
                      <ArrowUpRightIcon className="size-4" aria-hidden="true" />
                    ) : (
                      <ArrowDownLeftIcon className="size-4" aria-hidden="true" />
                    )}
                    <span>{formatINR(totalBalance)}</span>
                  </p>
                </div>
              </div>

              <div className="divide-y divide-border rounded-2xl border border-border bg-card px-4 text-card-foreground shadow-sm">
                {rows.map((row) => (
                  <div key={row.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <img
                        src={row.avatarSrc}
                        alt={row.name}
                        className="block aspect-square size-10 shrink-0 rounded-full border border-border object-cover"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-sans text-sm font-semibold text-foreground">
                          {row.name}
                        </p>
                        <p className="truncate font-sans text-xs text-muted-foreground">
                          {row.lastActivity}
                        </p>
                      </div>
                    </div>

                    <span
                      className={cn(
                        "inline-flex shrink-0 items-center gap-1 font-sans text-sm font-bold tabular-nums",
                        isSupplier ? "text-destructive" : "text-primary",
                      )}
                    >
                      {isSupplier ? (
                        <ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
                      ) : (
                        <ArrowDownLeftIcon className="size-3.5" aria-hidden="true" />
                      )}
                      <span>{formatINR(row.balance)}</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right column: concise explanation */}
          <div className="order-1 min-w-0 space-y-4 lg:order-2 lg:col-span-6">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-primary">
              Two-sided khata
            </p>
            <h2 className="font-sans text-2xl font-bold tracking-tighter text-foreground sm:text-4xl">
              Customers and suppliers in one place.
            </h2>
            <p className="max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
              Keep customer credit you need to collect separate from supplier stock bills you owe,
              with live totals always up to date.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
