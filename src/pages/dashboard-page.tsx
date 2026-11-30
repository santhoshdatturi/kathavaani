import { useMemo, useState } from "react";
import {
  AlertCircleIcon,
  ArrowDownLeftIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  Loader2Icon,
  ReceiptTextIcon,
  ScaleIcon,
  TruckIcon,
  UsersIcon,
} from "lucide-react";
import { Link } from "react-router";
import { Bar, BarChart, CartesianGrid, Pie, PieChart, XAxis, YAxis } from "recharts";
import { AppShell } from "@/components/app-shell";
import { CustomerAvatar } from "@/components/customer-avatar";
import { Button } from "@/components/ui/button";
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
import { VoiceWorkspaceActions } from "@/components/voice-workspace-actions";
import { useDashboard } from "@/hooks/use-dashboard";
import { formatINR } from "@/lib/format";

const PERIOD_OPTIONS = [7, 14, 30] as const;

const dayShortFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
});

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

const balanceSplitConfig = {
  receivables: {
    label: "Customers owe you",
    color: "var(--primary)",
    icon: UsersIcon,
  },
  payables: {
    label: "You owe suppliers",
    color: "var(--destructive)",
    icon: TruckIcon,
  },
} satisfies ChartConfig;

function parseNum(value: string): number {
  const n = Number.parseFloat(value);
  return Number.isFinite(n) ? n : 0;
}

function formatCompactINR(value: number): string {
  if (Math.abs(value) >= 100_000) {
    return `₹${(value / 100_000).toFixed(1)}L`;
  }
  if (Math.abs(value) >= 1_000) {
    return `₹${(value / 1_000).toFixed(1)}k`;
  }
  return `₹${Math.round(value)}`;
}

function formatDayTick(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  return dayShortFormatter.format(parsed);
}

export function DashboardPage() {
  const [days, setDays] = useState<(typeof PERIOD_OPTIONS)[number]>(14);
  const [cashflowKind, setCashflowKind] = useState<"customer" | "supplier">("customer");

  const dashboardQuery = useDashboard(days);
  const summary = dashboardQuery.data;

  const chartData = useMemo(() => {
    if (!summary) {
      return [];
    }
    return summary.daily_cashflow.map((point) => ({
      date: point.date,
      label: formatDayTick(point.date),
      creditGiven: parseNum(point.credit_given),
      paymentReceived: parseNum(point.payment_received),
      creditReceived: parseNum(point.credit_received),
      paymentMade: parseNum(point.payment_made),
    }));
  }, [summary]);

  const custRecvNum = parseNum(summary?.customer_receivable_total ?? "0");
  const custAdvNum = parseNum(summary?.customer_advance_total ?? "0");
  const supPayNum = parseNum(summary?.supplier_payable_total ?? "0");
  const supAdvNum = parseNum(summary?.supplier_advance_total ?? "0");
  const netNum = parseNum(summary?.net_position ?? "0");

  const periodCustCredit = parseNum(summary?.period_credit_given ?? "0");
  const periodCustPaid = parseNum(summary?.period_payment_received ?? "0");
  const periodSupCredit = parseNum(summary?.period_credit_received ?? "0");
  const periodSupPaid = parseNum(summary?.period_payment_made ?? "0");

  const totalExposure = custRecvNum + supPayNum;
  const customerSharePct = totalExposure > 0 ? Math.round((custRecvNum / totalExposure) * 100) : 0;
  const supplierSharePct = totalExposure > 0 ? 100 - customerSharePct : 0;

  const customerCollectionRate =
    periodCustCredit > 0
      ? Math.min(999, Math.round((periodCustPaid / periodCustCredit) * 100))
      : null;
  const supplierRepaymentRate =
    periodSupCredit > 0 ? Math.min(999, Math.round((periodSupPaid / periodSupCredit) * 100)) : null;

  const splitChartData = useMemo(() => {
    if (totalExposure <= 0) {
      return [];
    }
    return [
      {
        name: "receivables",
        value: custRecvNum,
        fill: "var(--color-receivables)",
      },
      {
        name: "payables",
        value: supPayNum,
        fill: "var(--color-payables)",
      },
    ];
  }, [custRecvNum, supPayNum, totalExposure]);

  const hasCashflowActivity = chartData.some((item) =>
    cashflowKind === "customer"
      ? item.creditGiven > 0 || item.paymentReceived > 0
      : item.creditReceived > 0 || item.paymentMade > 0,
  );

  const topCustomers = summary?.top_customers ?? [];
  const topSuppliers = summary?.top_suppliers ?? [];
  const topCustomersMax = Math.max(
    ...topCustomers.map((item) => parseNum(item.outstanding_balance)),
    1,
  );
  const topSuppliersMax = Math.max(
    ...topSuppliers.map((item) => parseNum(item.outstanding_balance)),
    1,
  );

  return (
    <AppShell
      crumbs={[{ label: "Ledger", to: "/ledger" }, { label: "Dashboard" }]}
      actions={
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div
            role="group"
            aria-label="Statistics timeframe"
            className="inline-flex items-center rounded-lg border border-border bg-muted/50 p-0.5"
          >
            {PERIOD_OPTIONS.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setDays(option)}
                className={`min-h-9 rounded-md px-2.5 py-1 text-sm font-semibold transition-colors sm:min-h-0 sm:text-xs ${
                  days === option
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {option}d
              </button>
            ))}
          </div>
          <Button
            variant="outline"
            render={<Link to="/ledger" />}
            className="h-10 gap-1.5 rounded-lg px-3 sm:h-8"
          >
            <span className="hidden sm:inline">Open ledger</span>
            <span className="sm:hidden">Ledger</span>
            <ArrowRightIcon className="size-3.5" aria-hidden="true" />
          </Button>
        </div>
      }
    >
      <div className="space-y-4 pb-20">
        {dashboardQuery.isLoading ? (
          <div className="flex min-h-64 items-center justify-center rounded-2xl border border-border bg-card p-6">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
              <span>Loading ledger statistics</span>
            </div>
          </div>
        ) : dashboardQuery.isError || !summary ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card p-8 text-center">
            <AlertCircleIcon className="size-8 text-destructive" aria-hidden="true" />
            <div className="space-y-1">
              <h2 className="text-base font-semibold">Could not load dashboard statistics</h2>
              <p className="text-sm text-muted-foreground">
                Please check your connection and try again.
              </p>
            </div>
            <Button onClick={() => dashboardQuery.refetch()} className="min-h-11 rounded-xl">
              Retry
            </Button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Link
                to="/ledger?tab=customer"
                className="group rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-xs transition-colors hover:bg-accent/50"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <UsersIcon className="size-3.5" aria-hidden="true" />
                    <span>To collect</span>
                  </span>
                  <span className="flex size-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <ArrowDownLeftIcon className="size-4" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-2 font-sans text-2xl font-bold tracking-tight tabular-nums text-primary">
                  {formatINR(custRecvNum)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {summary.customers_with_dues_count} of {summary.customers_total_count} customers
                  owing
                  {custAdvNum > 0 ? ` · ${formatINR(custAdvNum)} advance` : ""}
                </p>
              </Link>

              <Link
                to="/ledger?tab=supplier"
                className="group rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-xs transition-colors hover:bg-accent/50"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <TruckIcon className="size-3.5" aria-hidden="true" />
                    <span>To pay</span>
                  </span>
                  <span className="flex size-8 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
                    <ArrowUpRightIcon className="size-4" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-2 font-sans text-2xl font-bold tracking-tight tabular-nums text-destructive">
                  {formatINR(supPayNum)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {summary.suppliers_with_dues_count} of {summary.suppliers_total_count} suppliers
                  payable
                  {supAdvNum > 0 ? ` · ${formatINR(supAdvNum)} advance` : ""}
                </p>
              </Link>

              <div className="rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <ScaleIcon className="size-3.5" aria-hidden="true" />
                    <span>Net position</span>
                  </span>
                  <span
                    className={`flex size-8 items-center justify-center rounded-xl ${
                      netNum > 0
                        ? "bg-primary/10 text-primary"
                        : netNum < 0
                          ? "bg-destructive/10 text-destructive"
                          : "bg-muted text-foreground"
                    }`}
                  >
                    {netNum > 0 ? (
                      <ArrowDownLeftIcon className="size-4" aria-hidden="true" />
                    ) : netNum < 0 ? (
                      <ArrowUpRightIcon className="size-4" aria-hidden="true" />
                    ) : (
                      <ScaleIcon className="size-4" aria-hidden="true" />
                    )}
                  </span>
                </div>
                <p
                  className={`mt-2 font-sans text-2xl font-bold tracking-tight tabular-nums ${
                    netNum > 0
                      ? "text-primary"
                      : netNum < 0
                        ? "text-destructive"
                        : "text-foreground"
                  }`}
                >
                  {netNum > 0 ? "+" : netNum < 0 ? "-" : ""}
                  {formatINR(Math.abs(netNum))}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {netNum > 0
                    ? "More receivables than payables"
                    : netNum < 0
                      ? "More payables than receivables"
                      : "Receivables and payables balanced"}
                </p>
              </div>

              <div className="rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {days}-day activity
                  </span>
                  <span className="flex size-8 items-center justify-center rounded-xl bg-muted text-foreground">
                    <ReceiptTextIcon className="size-4" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-2 font-sans text-2xl font-bold tracking-tight tabular-nums text-foreground">
                  {summary.period_tx_count}{" "}
                  <span className="font-sans text-sm font-medium text-muted-foreground">
                    {summary.period_tx_count === 1 ? "entry" : "entries"}
                  </span>
                </p>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <UsersIcon className="size-3" aria-hidden="true" />
                    <ArrowDownLeftIcon className="size-3 text-primary" aria-hidden="true" />
                    <span>{formatINR(periodCustPaid)}</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <TruckIcon className="size-3" aria-hidden="true" />
                    <ArrowUpRightIcon className="size-3 text-destructive" aria-hidden="true" />
                    <span>{formatINR(periodSupPaid)}</span>
                  </span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <Card
                size="sm"
                className="rounded-2xl border border-border bg-card shadow-xs ring-0 lg:col-span-8"
              >
                <CardHeader className="flex flex-col gap-3 border-b border-border pb-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <CardTitle className="font-sans text-base font-bold">
                      Daily cashflow ({days} days)
                    </CardTitle>
                    <CardDescription className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                      {cashflowKind === "customer" ? (
                        <>
                          <span className="inline-flex items-center gap-1">
                            <ArrowUpRightIcon
                              className="size-3 text-destructive"
                              aria-hidden="true"
                            />
                            <span>Credit given {formatINR(periodCustCredit)}</span>
                          </span>
                          <span className="hidden sm:inline" aria-hidden="true">
                            ·
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <ArrowDownLeftIcon className="size-3 text-primary" aria-hidden="true" />
                            <span>Received {formatINR(periodCustPaid)}</span>
                          </span>
                          {customerCollectionRate !== null && (
                            <>
                              <span className="hidden sm:inline" aria-hidden="true">
                                ·
                              </span>
                              <span>{customerCollectionRate}% collected</span>
                            </>
                          )}
                        </>
                      ) : (
                        <>
                          <span className="inline-flex items-center gap-1">
                            <ArrowUpRightIcon
                              className="size-3 text-destructive"
                              aria-hidden="true"
                            />
                            <span>Stock credit {formatINR(periodSupCredit)}</span>
                          </span>
                          <span className="hidden sm:inline" aria-hidden="true">
                            ·
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <ArrowDownLeftIcon className="size-3 text-primary" aria-hidden="true" />
                            <span>Paid {formatINR(periodSupPaid)}</span>
                          </span>
                          {supplierRepaymentRate !== null && (
                            <>
                              <span className="hidden sm:inline" aria-hidden="true">
                                ·
                              </span>
                              <span>{supplierRepaymentRate}% paid back</span>
                            </>
                          )}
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

                <CardContent>
                  {!hasCashflowActivity ? (
                    <div className="flex h-60 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-background/40 p-6 text-center">
                      <p className="text-sm font-medium text-foreground">
                        No {cashflowKind} entries in the last {days} days
                      </p>
                      <p className="max-w-xs text-xs text-muted-foreground">
                        Tap the mic button below or open the ledger to record credit or payments.
                      </p>
                    </div>
                  ) : (
                    <ChartContainer
                      config={cashflowKind === "customer" ? customerFlowConfig : supplierFlowConfig}
                      className="h-64 w-full"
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
                                  <span className="text-muted-foreground">
                                    {cashflowKind === "customer"
                                      ? (customerFlowConfig[name as keyof typeof customerFlowConfig]
                                          ?.label ?? String(name))
                                      : (supplierFlowConfig[name as keyof typeof supplierFlowConfig]
                                          ?.label ?? String(name))}
                                  </span>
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
                              radius={[6, 6, 0, 0]}
                            />
                            <Bar
                              dataKey="paymentReceived"
                              fill="var(--color-paymentReceived)"
                              radius={[6, 6, 0, 0]}
                            />
                          </>
                        ) : (
                          <>
                            <Bar
                              dataKey="creditReceived"
                              fill="var(--color-creditReceived)"
                              radius={[6, 6, 0, 0]}
                            />
                            <Bar
                              dataKey="paymentMade"
                              fill="var(--color-paymentMade)"
                              radius={[6, 6, 0, 0]}
                            />
                          </>
                        )}
                      </BarChart>
                    </ChartContainer>
                  )}
                </CardContent>
              </Card>

              <Card
                size="sm"
                className="rounded-2xl border border-border bg-card shadow-xs ring-0 lg:col-span-4"
              >
                <CardHeader className="border-b border-border pb-3">
                  <div>
                    <CardTitle className="font-sans text-base font-bold">
                      Receivables vs payables
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Share of active outstanding ledger balances
                    </CardDescription>
                  </div>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col justify-between gap-4">
                  {totalExposure <= 0 ? (
                    <div className="flex h-52 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-background/40 p-6 text-center">
                      <p className="text-sm font-medium text-foreground">All accounts settled</p>
                      <p className="text-xs text-muted-foreground">
                        Outstanding dues and payables will appear here.
                      </p>
                    </div>
                  ) : (
                    <>
                      <ChartContainer
                        config={balanceSplitConfig}
                        className="mx-auto aspect-square max-h-52 w-full"
                      >
                        <PieChart>
                          <ChartTooltip
                            content={
                              <ChartTooltipContent
                                hideLabel
                                formatter={(value, name) => (
                                  <div className="flex items-center justify-between gap-4">
                                    <span className="text-muted-foreground">
                                      {balanceSplitConfig[name as keyof typeof balanceSplitConfig]
                                        ?.label ?? String(name)}
                                    </span>
                                    <span className="font-sans font-bold tabular-nums text-foreground">
                                      {formatINR(Number(value))}
                                    </span>
                                  </div>
                                )}
                              />
                            }
                          />
                          <Pie
                            data={splitChartData}
                            dataKey="value"
                            nameKey="name"
                            innerRadius={52}
                            outerRadius={78}
                            strokeWidth={2}
                          />
                        </PieChart>
                      </ChartContainer>

                      <div className="space-y-2.5 text-xs">
                        <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background/60 px-3 py-2">
                          <span className="flex items-center gap-2 font-medium text-foreground">
                            <UsersIcon className="size-3.5" aria-hidden="true" />
                            <span>To collect ({customerSharePct}%)</span>
                          </span>
                          <span className="inline-flex items-center gap-1 font-sans font-bold tabular-nums text-primary">
                            <ArrowDownLeftIcon className="size-3.5" aria-hidden="true" />
                            <span>{formatINR(custRecvNum)}</span>
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background/60 px-3 py-2">
                          <span className="flex items-center gap-2 font-medium text-foreground">
                            <TruckIcon className="size-3.5" aria-hidden="true" />
                            <span>To pay ({supplierSharePct}%)</span>
                          </span>
                          <span className="inline-flex items-center gap-1 font-sans font-bold tabular-nums text-destructive">
                            <ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
                            <span>{formatINR(supPayNum)}</span>
                          </span>
                        </div>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* Top customers */}
              <Card size="sm" className="rounded-2xl border border-border bg-card shadow-xs ring-0">
                <CardHeader className="border-b border-border pb-3">
                  <div className="flex items-center gap-2 text-card-foreground">
                    <UsersIcon className="size-4" aria-hidden="true" />
                    <CardTitle className="font-sans text-base font-bold">Top customers</CardTitle>
                  </div>
                  <CardDescription className="text-xs">
                    Highest outstanding customer dues
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {topCustomers.length === 0 ? (
                    <p className="py-8 text-center text-sm text-muted-foreground">
                      No customers currently owe money.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {topCustomers.map((party) => {
                        const bal = parseNum(party.outstanding_balance);
                        const widthPct = Math.max(8, Math.round((bal / topCustomersMax) * 100));
                        return (
                          <Link
                            key={party.id}
                            to={`/customers/${party.id}`}
                            className="block rounded-xl border border-border bg-background/50 p-3 transition-colors hover:bg-accent/60"
                          >
                            <div className="flex items-center justify-between gap-3">
                              <div className="flex min-w-0 items-center gap-2.5">
                                <CustomerAvatar
                                  name={party.name}
                                  photoFileId={party.photo_file_id}
                                  size="md"
                                />
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-semibold text-foreground">
                                    {party.name}
                                  </p>
                                  {party.phone && (
                                    <p className="truncate text-xs text-muted-foreground">
                                      {party.phone}
                                    </p>
                                  )}
                                </div>
                              </div>
                              <span className="inline-flex shrink-0 items-center gap-1 font-sans text-sm font-bold tabular-nums text-foreground">
                                <ArrowDownLeftIcon
                                  className="size-3.5 text-primary"
                                  aria-hidden="true"
                                />
                                <span>{formatINR(bal)}</span>
                              </span>
                            </div>
                            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                              <div
                                style={{ width: `${widthPct}%` }}
                                className="h-full rounded-full bg-foreground/25"
                              />
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Top suppliers */}
              <Card size="sm" className="rounded-2xl border border-border bg-card shadow-xs ring-0">
                <CardHeader className="border-b border-border pb-3">
                  <div className="flex items-center gap-2 text-card-foreground">
                    <TruckIcon className="size-4" aria-hidden="true" />
                    <CardTitle className="font-sans text-base font-bold">Top suppliers</CardTitle>
                  </div>
                  <CardDescription className="text-xs">
                    Highest outstanding supplier payables
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {topSuppliers.length === 0 ? (
                    <p className="py-8 text-center text-sm text-muted-foreground">
                      No suppliers currently have pending dues.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {topSuppliers.map((party) => {
                        const bal = parseNum(party.outstanding_balance);
                        const widthPct = Math.max(8, Math.round((bal / topSuppliersMax) * 100));
                        return (
                          <Link
                            key={party.id}
                            to={`/suppliers/${party.id}`}
                            className="block rounded-xl border border-border bg-background/50 p-3 transition-colors hover:bg-accent/60"
                          >
                            <div className="flex items-center justify-between gap-3">
                              <div className="flex min-w-0 items-center gap-2.5">
                                <CustomerAvatar
                                  name={party.name}
                                  photoFileId={party.photo_file_id}
                                  size="md"
                                />
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-semibold text-foreground">
                                    {party.name}
                                  </p>
                                  {party.phone && (
                                    <p className="truncate text-xs text-muted-foreground">
                                      {party.phone}
                                    </p>
                                  )}
                                </div>
                              </div>
                              <span className="inline-flex shrink-0 items-center gap-1 font-sans text-sm font-bold tabular-nums text-foreground">
                                <ArrowUpRightIcon
                                  className="size-3.5 text-destructive"
                                  aria-hidden="true"
                                />
                                <span>{formatINR(bal)}</span>
                              </span>
                            </div>
                            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                              <div
                                style={{ width: `${widthPct}%` }}
                                className="h-full rounded-full bg-foreground/25"
                              />
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </div>

      <VoiceWorkspaceActions />
    </AppShell>
  );
}
