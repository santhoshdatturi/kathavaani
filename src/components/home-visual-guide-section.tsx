import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  BellRingIcon,
  EyeIcon,
  PhoneIcon,
  PlayIcon,
  ReceiptTextIcon,
  TruckIcon,
  UsersIcon,
} from "lucide-react";
import { formatINR } from "@/lib/format";
import { cn } from "@/lib/utils";

interface GuideEntry {
  id: string;
  title: string;
  note?: string;
  date: string;
  amount: number;
  balanceAfter: number;
  isUpArrow: boolean;
  hasVoiceNote?: boolean;
  voiceDuration?: string;
}

interface GuideLegendItem {
  symbol: "up" | "down" | "minus";
  isMinusGreen?: boolean;
  label: string;
  detail: string;
}

interface VisualGuideParty {
  kind: "customer" | "supplier";
  name: string;
  phone: string;
  avatarSrc: string;
  aliases: ReadonlyArray<string>;
  balanceLabel: string;
  balanceAmount: number;
  creditButtonLabel: string;
  entries: ReadonlyArray<GuideEntry>;
  legend: ReadonlyArray<GuideLegendItem>;
}

const NOTE_WAVE_BARS = [0.35, 0.7, 0.5, 0.9, 0.65, 0.85, 0.45, 0.75, 0.55, 0.8, 0.4] as const;

const GUIDE_PARTIES: ReadonlyArray<VisualGuideParty> = [
  {
    kind: "customer",
    name: "Ramesh Kumar",
    phone: "+91 98480 12345",
    avatarSrc: "/demo/demo-customer.jpg",
    aliases: ["Ramesh", "Ramesh Kirana"],
    balanceLabel: "To collect",
    balanceAmount: 1700,
    creditButtonLabel: "Add credit",
    entries: [
      {
        id: "vc-1",
        title: "Credit given",
        date: "1 Dec, 9:41 am",
        amount: 500,
        balanceAfter: 1700,
        isUpArrow: true,
        hasVoiceNote: true,
        voiceDuration: "0:03",
      },
      {
        id: "vc-2",
        title: "Payment received",
        note: "UPI transfer",
        date: "30 Nov, 6:17 pm",
        amount: 800,
        balanceAfter: 1200,
        isUpArrow: false,
      },
      {
        id: "vc-3",
        title: "Credit given",
        note: "Sugar 2kg & tea powder",
        date: "27 Nov, 11:33 am",
        amount: 2000,
        balanceAfter: 2000,
        isUpArrow: true,
      },
    ],
    legend: [
      {
        symbol: "down",
        label: "Green down arrow",
        detail: "Money to collect or payment received",
      },
      {
        symbol: "up",
        label: "Red up arrow",
        detail: "Credit given to customer",
      },
      {
        symbol: "minus",
        isMinusGreen: false,
        label: "Red minus (-)",
        detail: "Customer paid you in advance",
      },
    ],
  },
  {
    kind: "supplier",
    name: "Balaji Traders",
    phone: "+91 98490 54321",
    avatarSrc: "/demo/demo-supplier.jpg",
    aliases: ["Balaji", "Balaji Wholesale"],
    balanceLabel: "To pay",
    balanceAmount: 6400,
    creditButtonLabel: "Add credit owed",
    entries: [
      {
        id: "vs-1",
        title: "Credit owed",
        date: "1 Dec, 9:41 am",
        amount: 2400,
        balanceAfter: 6400,
        isUpArrow: true,
        hasVoiceNote: true,
        voiceDuration: "0:03",
      },
      {
        id: "vs-2",
        title: "Payment made",
        note: "Bank transfer",
        date: "30 Nov, 4:10 pm",
        amount: 1500,
        balanceAfter: 4000,
        isUpArrow: false,
      },
      {
        id: "vs-3",
        title: "Credit owed",
        note: "Rice 25kg & cooking oil",
        date: "28 Nov, 2:15 pm",
        amount: 5500,
        balanceAfter: 5500,
        isUpArrow: true,
      },
    ],
    legend: [
      {
        symbol: "up",
        label: "Red up arrow",
        detail: "Amount to pay or stock taken on credit",
      },
      {
        symbol: "down",
        label: "Green down arrow",
        detail: "Payment made to supplier",
      },
      {
        symbol: "minus",
        isMinusGreen: true,
        label: "Green minus (-)",
        detail: "Advance paid to supplier",
      },
    ],
  },
];

export function HomeVisualGuideSection() {
  return (
    <section className="border-t border-border/70 py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl space-y-2.5">
          <p className="inline-flex items-center gap-2 font-sans text-xs font-semibold uppercase tracking-widest text-primary">
            <EyeIcon className="size-3.5" aria-hidden="true" />
            <span>Understand at a glance</span>
          </p>
          <h2 className="font-sans text-2xl font-bold tracking-tighter text-foreground sm:text-4xl">
            Understand every account without reading a word.
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            Profile photos, directional arrows, and colors show who owes what at a glance.
          </p>
        </div>

        {/* Side-by-side /party/:id UI examples + separate legend per party */}
        <div className="mt-8 grid gap-6 lg:grid-cols-2 lg:gap-8">
          {GUIDE_PARTIES.map((party) => {
            const isSupplier = party.kind === "supplier";
            const PartyIcon = isSupplier ? TruckIcon : UsersIcon;

            return (
              <div key={party.kind} className="space-y-3 rounded-2xl bg-muted/35 p-4 sm:p-5">
                {/* Party header card matching /party/:id */}
                <div className="rounded-2xl border border-border bg-card px-4 py-3.5 text-card-foreground shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="relative shrink-0">
                        <img
                          src={party.avatarSrc}
                          alt={party.name}
                          className="block aspect-square size-12 shrink-0 rounded-full border border-border object-cover"
                        />
                        <span
                          aria-hidden="true"
                          className="absolute -right-0.5 -bottom-0.5 flex size-5 items-center justify-center rounded-full border-2 border-card bg-muted text-foreground"
                        >
                          <PartyIcon className="size-2.5" />
                        </span>
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <p className="truncate font-sans text-base font-bold tracking-tight text-foreground">
                          {party.name}
                        </p>
                        <p className="inline-flex items-center gap-1 font-sans text-xs text-muted-foreground">
                          <PhoneIcon className="size-3 shrink-0" aria-hidden="true" />
                          <span className="truncate">{party.phone}</span>
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="font-sans text-[11px] font-medium text-muted-foreground">
                        {party.balanceLabel}
                      </p>
                      <div className="mt-0.5 flex items-center justify-end gap-1">
                        {isSupplier ? (
                          <ArrowUpRightIcon
                            className="size-4 text-destructive"
                            aria-hidden="true"
                          />
                        ) : (
                          <ArrowDownLeftIcon className="size-4 text-primary" aria-hidden="true" />
                        )}
                        <p className="font-sans text-xl font-bold tracking-tight tabular-nums text-foreground">
                          {formatINR(party.balanceAmount)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Alias pills matching /party/:id */}
                  <div className="mt-3 flex flex-wrap gap-1.5 border-t border-border pt-2.5">
                    {party.aliases.map((alias) => (
                      <span
                        key={alias}
                        className="inline-flex items-center rounded-full border border-border bg-background px-2.5 py-0.5 font-sans text-xs font-medium text-foreground"
                      >
                        {alias}
                      </span>
                    ))}
                  </div>

                  {/* Action row matching /party/:id */}
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
                    <span className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-border bg-background px-3 font-sans text-xs font-semibold text-foreground">
                      <ArrowUpRightIcon className="size-3.5 text-destructive" aria-hidden="true" />
                      <span>{party.creditButtonLabel}</span>
                    </span>
                    {!isSupplier && (
                      <span
                        aria-hidden="true"
                        className="inline-flex size-9 items-center justify-center rounded-xl border border-border bg-background text-foreground"
                      >
                        <BellRingIcon className="size-3.5" />
                      </span>
                    )}
                    <span className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-3 font-sans text-xs font-semibold text-primary-foreground">
                      <ArrowDownLeftIcon className="size-3.5" aria-hidden="true" />
                      <span>Record payment</span>
                    </span>
                  </div>
                </div>

                {/* Transactions card matching /party/:id */}
                <div className="rounded-2xl border border-border bg-card px-4 pt-3 pb-1 text-card-foreground shadow-xs">
                  <div className="flex items-center gap-2 border-b border-border pb-2.5">
                    <ReceiptTextIcon className="size-4 text-muted-foreground" aria-hidden="true" />
                    <span className="font-sans text-sm font-bold text-foreground">
                      Transactions
                    </span>
                  </div>

                  <div className="divide-y divide-border">
                    {party.entries.map((entry) => (
                      <div key={entry.id} className="flex items-start justify-between gap-3 py-3">
                        <div className="flex min-w-0 items-start gap-2.5">
                          <div
                            className={cn(
                              "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full",
                              entry.isUpArrow
                                ? "bg-destructive/10 text-destructive"
                                : "bg-primary/10 text-primary",
                            )}
                          >
                            {entry.isUpArrow ? (
                              <ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
                            ) : (
                              <ArrowDownLeftIcon className="size-3.5" aria-hidden="true" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-sans text-xs font-semibold text-foreground">
                              {entry.title}
                            </p>
                            <p className="mt-0.5 font-sans text-[11px] text-muted-foreground">
                              {entry.date}
                            </p>
                            {entry.note && (
                              <p className="mt-0.5 truncate font-sans text-[11px] text-muted-foreground">
                                {entry.note}
                              </p>
                            )}
                            {entry.hasVoiceNote && (
                              <div className="mt-1.5 flex w-44 items-center gap-2 rounded-full border border-border bg-muted/50 px-2 py-1">
                                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                                  <PlayIcon
                                    className="ml-0.5 size-2.5 fill-current"
                                    aria-hidden="true"
                                  />
                                </span>
                                <div
                                  className="flex min-w-0 flex-1 items-center gap-[2px]"
                                  aria-hidden="true"
                                >
                                  {NOTE_WAVE_BARS.map((weight, idx) => (
                                    <span
                                      key={idx}
                                      style={{ height: `${Math.round(weight * 12)}px` }}
                                      className="w-0.5 flex-1 rounded-full bg-muted-foreground/35"
                                    />
                                  ))}
                                </div>
                                <span className="shrink-0 font-sans text-[11px] tabular-nums text-muted-foreground">
                                  {entry.voiceDuration ?? "0:03"}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="shrink-0 text-right">
                          <p
                            className={cn(
                              "font-sans text-xs font-bold tabular-nums",
                              entry.isUpArrow ? "text-destructive" : "text-primary",
                            )}
                          >
                            {formatINR(entry.amount)}
                          </p>
                          <p className="mt-0.5 font-sans text-[11px] font-medium tabular-nums text-muted-foreground">
                            Bal {formatINR(entry.balanceAfter)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Separate arrow & minus (-) legend for this party type */}
                <div className="space-y-2 pt-1">
                  {party.legend.map((item) => (
                    <div key={item.label} className="flex items-center gap-2.5 font-sans text-xs">
                      {item.symbol === "up" && (
                        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                          <ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
                        </span>
                      )}
                      {item.symbol === "down" && (
                        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                          <ArrowDownLeftIcon className="size-3.5" aria-hidden="true" />
                        </span>
                      )}
                      {item.symbol === "minus" && (
                        <span
                          className={cn(
                            "flex size-6 shrink-0 items-center justify-center rounded-full bg-card font-bold",
                            item.isMinusGreen ? "text-primary" : "text-destructive",
                          )}
                          aria-hidden="true"
                        >
                          -
                        </span>
                      )}
                      <span className="font-semibold text-foreground">{item.label}</span>
                      <span className="text-muted-foreground">{item.detail}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
