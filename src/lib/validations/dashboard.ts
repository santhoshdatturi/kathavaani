import { z } from "zod";

export const dashboardCashflowPointSchema = z.object({
  date: z.string(),
  credit_given: z.string(),
  payment_received: z.string(),
  credit_received: z.string(),
  payment_made: z.string(),
});

export const dashboardPartyRankingSchema = z.object({
  id: z.string(),
  name: z.string(),
  phone: z.string().nullable(),
  photo_file_id: z.string().nullable(),
  outstanding_balance: z.string(),
});

export const dashboardRecentTransactionSchema = z.object({
  id: z.string(),
  party_kind: z.enum(["customer", "supplier"]),
  party_id: z.string(),
  party_name: z.string(),
  party_photo_file_id: z.string().nullable(),
  type: z.string(),
  amount: z.string(),
  note: z.string().nullable(),
  created_at: z.string(),
});

export const dashboardHistorySchema = z.array(dashboardRecentTransactionSchema);

export const dashboardSummarySchema = z.object({
  period_days: z.number(),
  customer_receivable_total: z.string(),
  customer_advance_total: z.string(),
  customers_with_dues_count: z.number(),
  customers_total_count: z.number(),
  supplier_payable_total: z.string(),
  supplier_advance_total: z.string(),
  suppliers_with_dues_count: z.number(),
  suppliers_total_count: z.number(),
  net_position: z.string(),
  period_credit_given: z.string(),
  period_payment_received: z.string(),
  period_credit_received: z.string(),
  period_payment_made: z.string(),
  period_tx_count: z.number(),
  daily_cashflow: z.array(dashboardCashflowPointSchema),
  top_customers: z.array(dashboardPartyRankingSchema),
  top_suppliers: z.array(dashboardPartyRankingSchema),
});

export type DashboardCashflowPoint = z.infer<typeof dashboardCashflowPointSchema>;
export type DashboardPartyRanking = z.infer<typeof dashboardPartyRankingSchema>;
export type DashboardRecentTransaction = z.infer<typeof dashboardRecentTransactionSchema>;
export type DashboardSummary = z.infer<typeof dashboardSummarySchema>;
