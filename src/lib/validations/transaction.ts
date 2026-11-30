import { z } from "zod";

export const CUSTOMER_TRANSACTION_TYPES = ["credit_given", "payment_received"] as const;
export const SUPPLIER_TRANSACTION_TYPES = ["credit_received", "payment_made"] as const;

export const customerTransactionTypeSchema = z.enum(CUSTOMER_TRANSACTION_TYPES);
export const supplierTransactionTypeSchema = z.enum(SUPPLIER_TRANSACTION_TYPES);

const ledgerTransactionBaseSchema = z.object({
  id: z.string(),
  amount: z.string(),
  note: z.string().nullable(),
  audio_file_id: z.string().nullable(),
  idempotency_key: z.string(),
  balance_after: z.string(),
  created_at: z.string(),
});

export const customerTransactionSchema = ledgerTransactionBaseSchema.extend({
  customer_id: z.string(),
  type: customerTransactionTypeSchema,
});

export const supplierTransactionSchema = ledgerTransactionBaseSchema.extend({
  supplier_id: z.string(),
  type: supplierTransactionTypeSchema,
});

export const transactionFormSchema = z.object({
  amount: z
    .string()
    .trim()
    .min(1, "Enter an amount")
    .regex(/^\d+(\.\d{1,2})?$/, "Enter a valid amount")
    .refine((val) => Number.parseFloat(val) > 0, {
      message: "Amount must be greater than zero",
    }),
  note: z.string().trim().max(500, "Note is too long"),
});

export type CustomerTransactionType = z.infer<typeof customerTransactionTypeSchema>;
export type SupplierTransactionType = z.infer<typeof supplierTransactionTypeSchema>;
export type LedgerTransactionType = CustomerTransactionType | SupplierTransactionType;
export type CustomerTransaction = z.infer<typeof customerTransactionSchema>;
export type SupplierTransaction = z.infer<typeof supplierTransactionSchema>;
export type TransactionFormValues = z.infer<typeof transactionFormSchema>;

export interface CustomerTransactionCreatePayload {
  customer_id: string;
  type: CustomerTransactionType;
  amount: string;
  note?: string | null;
  audio_file_id?: string | null;
  idempotency_key: string;
}

export interface SupplierTransactionCreatePayload {
  supplier_id: string;
  type: SupplierTransactionType;
  amount: string;
  note?: string | null;
  audio_file_id?: string | null;
  idempotency_key: string;
}
