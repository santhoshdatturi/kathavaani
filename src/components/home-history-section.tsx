import { useState } from "react";
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  HistoryIcon,
  TruckIcon,
  UsersIcon,
} from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatINR } from "@/lib/format";
import { cn } from "@/lib/utils";

type HistoryFilter = "all" | "customer" | "supplier";

interface HistorySampleRow {
  id: string;
  partyKind: "customer" | "supplier";
  partyName: string;
  avatarSrc: string;
  time: string;
  note?: string;
  amount: number;
  isCredit: boolean;
}

const HISTORY_ROWS: ReadonlyArray<HistorySampleRow> = [
  {
    id: "h-1",
    partyKind: "customer",
    partyName: "Ramesh Kumar",
    avatarSrc: "/demo/demo-customer.jpg",
    time: "1 Dec, 9:41 am",
    note: "Groceries",
    amount: 500,
    isCredit: true,
  },
  {
    id: "h-2",
    partyKind: "supplier",
    partyName: "Balaji Traders",
    avatarSrc: "/demo/demo-supplier.jpg",
    time: "1 Dec, 9:15 am",
    note: "Rice & oil stock",
    amount: 2400,
    isCredit: true,
  },
  {
    id: "h-3",
    partyKind: "customer",
    partyName: "Anita Devi",
    avatarSrc: "/demo/demo-customer-2.jpg",
    time: "30 Nov, 6:20 pm",
    note: "UPI transfer",
    amount: 400,
    isCredit: false,
  },
  {
    id: "h-4",
    partyKind: "supplier",
    partyName: "Sri Lakshmi Mills",
    avatarSrc: "/demo/demo-supplier-2.jpg",
    time: "30 Nov, 4:10 pm",
    note: "Bank transfer",
    amount: 1500,
    isCredit: false,
  },
  {
    id: "h-5",
    partyKind: "customer",
    partyName: "Kiran Reddy",
    avatarSrc: "/demo/demo-customer-4.jpg",
    time: "29 Nov, 11:05 am",
    note: "Sugar & tea",
    amount: 250,
    isCredit: true,
  },
  {
    id: "h-6",
    partyKind: "supplier",
    partyName: "Deccan Oil & Grains",
    avatarSrc: "/demo/demo-supplier-3.jpg",
    time: "28 Nov, 5:40 pm",
    note: "Cooking oil tins",
    amount: 3100,
    isCredit: true,
  },
  {
    id: "h-7",
    partyKind: "customer",
    partyName: "Suresh Babu",
    avatarSrc: "/demo/demo-customer-3.jpg",
    time: "28 Nov, 2:15 pm",
    note: "Cash payment",
    amount: 450,
    isCredit: false,
  },
  {
    id: "h-8",
    partyKind: "supplier",
    partyName: "Meena Distributors",
    avatarSrc: "/demo/demo-supplier-4.jpg",
    time: "27 Nov, 4:30 pm",
    note: "Packaged snacks",
    amount: 1850,
    isCredit: true,
  },
  {
    id: "h-9",
    partyKind: "customer",
    partyName: "Lakshmi Rao",
    avatarSrc: "/demo/demo-customer-5.jpg",
    time: "27 Nov, 10:15 am",
    note: "UPI advance",
    amount: 300,
    isCredit: false,
  },
  {
    id: "h-10",
    partyKind: "supplier",
    partyName: "Annapurna Spice Depot",
    avatarSrc: "/demo/demo-supplier-5.jpg",
    time: "26 Nov, 5:50 pm",
    note: "UPI payment",
    amount: 800,
    isCredit: false,
  },
];

export function HomeHistorySection() {
  const [filter, setFilter] = useState<HistoryFilter>("all");

  const filteredRows = (
    filter === "all" ? HISTORY_ROWS : HISTORY_ROWS.filter((row) => row.partyKind === filter)
  ).slice(0, 5);

  return (
    <section className="border-t border-border/70 py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left column */}
          <div className="min-w-0 space-y-4 lg:col-span-6">
            <p className="inline-flex items-center gap-2 font-sans text-xs font-semibold uppercase tracking-widest text-primary">
              <HistoryIcon className="size-3.5" aria-hidden="true" />
              <span>Full history</span>
            </p>
            <h2 className="font-sans text-2xl font-bold tracking-tighter text-foreground sm:text-4xl">
              Every entry in one timeline.
            </h2>
            <p className="max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
              Look back at any credit or payment across all customers and suppliers, filtered the
              way you want.
            </p>
          </div>

          {/* Right column: HistoryPage UI preview */}
          <div className="min-w-0 lg:col-span-6">
            <div className="-mx-4 space-y-4 rounded-none bg-muted/35 px-4 py-4 sm:mx-auto sm:w-full sm:max-w-lg sm:rounded-2xl sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="font-sans text-base font-bold tracking-tight text-foreground">
                  History
                </p>

                <Tabs
                  value={filter}
                  onValueChange={(value) => {
                    if (value === "all" || value === "customer" || value === "supplier") {
                      setFilter(value);
                    }
                  }}
                >
                  <TabsList className="grid grid-cols-3 sm:inline-flex sm:w-fit">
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
              </div>

              <div className="space-y-2">
                {filteredRows.map((row) => {
                  const isSupplier = row.partyKind === "supplier";
                  const BadgeIcon = isSupplier ? TruckIcon : UsersIcon;

                  return (
                    <div
                      key={row.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-3.5 py-3 text-card-foreground shadow-xs"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="relative shrink-0">
                          <img
                            src={row.avatarSrc}
                            alt={row.partyName}
                            className="block aspect-square size-11 shrink-0 rounded-full border border-border object-cover"
                          />
                          <span
                            aria-hidden="true"
                            className="absolute -right-0.5 -bottom-0.5 flex size-4.5 items-center justify-center rounded-full border-2 border-card bg-muted text-foreground"
                          >
                            <BadgeIcon className="size-2.5" />
                          </span>
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-sans text-sm font-semibold text-foreground">
                            {row.partyName}
                          </p>
                          <p className="mt-0.5 truncate font-sans text-xs text-muted-foreground">
                            {row.time}
                            {row.note ? ` · ${row.note}` : ""}
                          </p>
                        </div>
                      </div>

                      <span
                        className={cn(
                          "inline-flex shrink-0 items-center gap-1 font-sans text-sm font-bold tabular-nums",
                          row.isCredit ? "text-destructive" : "text-primary",
                        )}
                      >
                        {row.isCredit ? (
                          <ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
                        ) : (
                          <ArrowDownLeftIcon className="size-3.5" aria-hidden="true" />
                        )}
                        <span>{formatINR(row.amount)}</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
