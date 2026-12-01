import { ArrowDownLeftIcon, ArrowUpRightIcon } from "lucide-react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { formatINR } from "@/lib/format";

export interface DailyCashflowPoint {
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

function formatCompactINR(amount: number): string {
  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(1)}L`;
  }
  if (amount >= 1000) {
    return `₹${(amount / 1000).toFixed(amount % 1000 === 0 ? 0 : 1)}k`;
  }
  return `₹${amount}`;
}

export default function HomeDashboardChart({
  cashflowKind,
  chartData,
}: {
  cashflowKind: "customer" | "supplier";
  chartData: DailyCashflowPoint[];
}) {
  return (
    <ChartContainer
      config={cashflowKind === "customer" ? customerFlowConfig : supplierFlowConfig}
      className="h-60 w-full"
    >
      <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={16} fontSize={11} />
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
  );
}
