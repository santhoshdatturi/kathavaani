import { useMemo, useState } from "react";
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  BarChart3Icon,
  ReceiptTextIcon,
  ScaleIcon,
  TruckIcon,
  UsersIcon,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatINR } from "@/lib/format";

const PERIOD_OPTIONS = [7, 14, 30] as const;
type PeriodOption = (typeof PERIOD_OPTIONS)[number];
type CashflowKind = "customer" | "supplier";

interface DailyCashflowPoint {
  label: string;
  creditGiven: number;
  paymentReceived: number;
  creditReceived: number;
  paymentMade: number;
}

const customerFlowConfig = {
  creditGiven: {
    label: "Credit given",
    color: "var(--destructive)",
    icon: ArrowUpRightIcon,
  },
  paymentReceived: {
    label: "Payments received",
    color: "var(--primary)",
    icon: ArrowDownLeftIcon,
  },
} satisfies ChartConfig;

const supplierFlowConfig = {
  creditReceived: {
    label: "Stock credit owed",
    color: "var(--destructive)",
    icon: ArrowUpRightIcon,
  },
  paymentMade: {
    label: "Payments made",
    color: "var(--primary)",
    icon: ArrowDownLeftIcon,
  },
} satisfies ChartConfig;

const dayShortFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
});

function formatCompactINR(amount: number): string {
  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(1)}L`;
  }
  if (amount >= 1000) {
    return `₹${(amount / 1000).toFixed(amount % 1000 === 0 ? 0 : 1)}k`;
  }
  return `₹${amount}`;
}

function buildMockCashflow(days: PeriodOption): DailyCashflowPoint[] {
  const now = new Date();
  const points: DailyCashflowPoint[] = [];

  for (let i = days - 1; i >= 0; i -= 1) {
    const date = new Date(now);
    date.setDate(now.getDate() - i);
    const seed = (days - i) * 17;
    points.push({
      label: dayShortFormatter.format(date),
      creditGiven: 1200 + ((seed * 130) % 2600),
      paymentReceived: 900 + ((seed * 190) % 2400),
      creditReceived: 1500 + ((seed * 210) % 3200),
      paymentMade: 1000 + ((seed * 160) % 2500),
    });
  }

  return points;
}

const PERIOD_ENTRY_COUNTS: Record<PeriodOption, number> = {
  7: 26,
  14: 54,
  30: 112,
};

export function HomeDashboardSection() {
  const [days, setDays] = useState<PeriodOption>(7);
  const [cashflowKind, setCashflowKind] = useState<CashflowKind>("customer");

  const chartData = useMemo(() => buildMockCashflow(days), [days]);

  const totals = useMemo(
    () =>
      chartData.reduce(
        (acc, point) => ({
          creditGiven: acc.creditGiven + point.creditGiven,
          paymentReceived: acc.paymentReceived + point.paymentReceived,
          creditReceived: acc.creditReceived + point.creditReceived,
          paymentMade: acc.paymentMade + point.paymentMade,
        }),
        { creditGiven: 0, paymentReceived: 0, creditReceived: 0, paymentMade: 0 },
      ),
    [chartData],
  );

  const custRecv = 18450;
  const custAdv = 750;
  const supPay = 12300;
  const supAdv = 2000;
  const netNum = custRecv - supPay;

  return (
    <section className="border-t border-border/70 py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl space-y-2.5">
            <p className="inline-flex items-center gap-2 font-sans text-xs font-semibold uppercase tracking-widest text-primary">
              <BarChart3Icon className="size-3.5" aria-hidden="true" />
              <span>Daily overview</span>
            </p>
            <h2 className="font-sans text-2xl font-bold tracking-tighter text-foreground sm:text-4xl">
              See your whole shop at a glance.
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Track money to collect, bills to pay, and daily cashflow over 7, 14, or 30 days.
            </p>
          </div>

          <div
            role="group"
            aria-label="Dashboard timeframe"
            className="inline-flex w-fit items-center rounded-xl border border-border bg-muted/60 p-1"
          >
            {PERIOD_OPTIONS.map((option) => (
              <button
                key={option}
                type="button"
                onClick={(event) => {
                  if (event.detail > 0) {
                    event.currentTarget.blur();
                  }
                  setDays(option);
                }}
                className={`min-h-10 rounded-lg px-3 text-xs font-semibold transition-colors sm:min-h-8 ${
                  days === option
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {option}d
              </button>
            ))}
          </div>
        </div>

        <div className="-mx-4 mt-8 space-y-4 rounded-none bg-muted/35 px-4 py-4 sm:mx-0 sm:rounded-2xl sm:p-6">
          {/* Top 4 summary cards matching DashboardPage */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <UsersIcon className="size-3.5" aria-hidden="true" />
                  <span>To collect</span>
                </span>
                <span className="flex size-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <ArrowDownLeftIcon className="size-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2 font-sans text-2xl font-bold tracking-tight tabular-nums text-primary">
                {formatINR(custRecv)}
              </p>
              <p className="mt-1 font-sans text-xs text-muted-foreground">
                14 of 18 customers owing · {formatINR(custAdv)} advance
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <TruckIcon className="size-3.5" aria-hidden="true" />
                  <span>To pay</span>
                </span>
                <span className="flex size-8 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
                  <ArrowUpRightIcon className="size-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2 font-sans text-2xl font-bold tracking-tight tabular-nums text-destructive">
                {formatINR(supPay)}
              </p>
              <p className="mt-1 font-sans text-xs text-muted-foreground">
                5 of 7 suppliers payable · {formatINR(supAdv)} advance
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <ScaleIcon className="size-3.5" aria-hidden="true" />
                  <span>Net position</span>
                </span>
                <span className="flex size-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <ArrowDownLeftIcon className="size-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2 font-sans text-2xl font-bold tracking-tight tabular-nums text-primary">
                +{formatINR(netNum)}
              </p>
              <p className="mt-1 font-sans text-xs text-muted-foreground">
                More receivables than payables
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-sans text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {days}-day activity
                </span>
                <span className="flex size-8 items-center justify-center rounded-xl bg-muted text-foreground">
                  <ReceiptTextIcon className="size-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2 font-sans text-2xl font-bold tracking-tight tabular-nums text-foreground">
                {PERIOD_ENTRY_COUNTS[days]}{" "}
                <span className="font-sans text-sm font-medium text-muted-foreground">entries</span>
              </p>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-sans text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <UsersIcon className="size-3" aria-hidden="true" />
                  <ArrowDownLeftIcon className="size-3 text-primary" aria-hidden="true" />
                  <span>{formatINR(totals.paymentReceived)}</span>
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <TruckIcon className="size-3" aria-hidden="true" />
                  <ArrowUpRightIcon className="size-3 text-destructive" aria-hidden="true" />
                  <span>{formatINR(totals.paymentMade)}</span>
                </span>
              </p>
            </div>
          </div>

          {/* Daily cashflow BarChart matching DashboardPage */}
          <Card size="sm" className="rounded-2xl border border-border bg-card shadow-xs ring-0">
            <CardHeader className="flex flex-col gap-3 border-b border-border pb-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <CardTitle className="font-sans text-base font-bold">
                  Daily cashflow ({days} days)
                </CardTitle>
                <CardDescription className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-sans text-xs">
                  {cashflowKind === "customer" ? (
                    <>
                      <span className="inline-flex items-center gap-1">
                        <ArrowUpRightIcon className="size-3 text-destructive" aria-hidden="true" />
                        <span>Credit given {formatINR(totals.creditGiven)}</span>
                      </span>
                      <span className="hidden sm:inline" aria-hidden="true">
                        ·
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <ArrowDownLeftIcon className="size-3 text-primary" aria-hidden="true" />
                        <span>Payments received {formatINR(totals.paymentReceived)}</span>
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="inline-flex items-center gap-1">
                        <ArrowUpRightIcon className="size-3 text-destructive" aria-hidden="true" />
                        <span>Stock credit owed {formatINR(totals.creditReceived)}</span>
                      </span>
                      <span className="hidden sm:inline" aria-hidden="true">
                        ·
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <ArrowDownLeftIcon className="size-3 text-primary" aria-hidden="true" />
                        <span>Payments made {formatINR(totals.paymentMade)}</span>
                      </span>
                    </>
                  )}
                </CardDescription>
              </div>

              <CardAction className="w-full self-stretch sm:w-auto sm:self-start">
                <Tabs
                  value={cashflowKind}
                  onValueChange={(v) => {
                    if (v === "customer" || v === "supplier") {
                      setCashflowKind(v);
                    }
                  }}
                >
                  <TabsList className="grid w-full grid-cols-2 sm:inline-flex sm:w-fit">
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
              </CardAction>
            </CardHeader>

            <CardContent className="pt-4">
              <ChartContainer
                config={cashflowKind === "customer" ? customerFlowConfig : supplierFlowConfig}
                className="h-60 w-full"
              >
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    minTickGap={16}
                    fontSize={11}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    width={52}
                    fontSize={11}
                    tickFormatter={(val: number) => formatCompactINR(val)}
                  />
                  <ChartTooltip
                    cursor={{ fill: "var(--muted)", opacity: 0.4 }}
                    content={
                      <ChartTooltipContent
                        formatter={(value, name) => (
                          <div className="flex w-full items-center justify-between gap-4">
                            <span className="text-muted-foreground">{name}</span>
                            <span className="font-sans font-bold tabular-nums text-foreground">
                              {formatINR(Number(value))}
                            </span>
                          </div>
                        )}
                      />
                    }
                  />
                  <ChartLegend content={<ChartLegendContent />} />
                  {cashflowKind === "customer" ? (
                    <>
                      <Bar
                        dataKey="creditGiven"
                        fill="var(--color-creditGiven)"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={24}
                      />
                      <Bar
                        dataKey="paymentReceived"
                        fill="var(--color-paymentReceived)"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={24}
                      />
                    </>
                  ) : (
                    <>
                      <Bar
                        dataKey="creditReceived"
                        fill="var(--color-creditReceived)"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={24}
                      />
                      <Bar
                        dataKey="paymentMade"
                        fill="var(--color-paymentMade)"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={24}
                      />
                    </>
                  )}
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}
