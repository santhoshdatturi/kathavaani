import { z } from "zod";

export const partySchema = z.object({
  id: z.string(),
  name: z.string(),
  phone: z.string().nullable(),
  aliases: z.array(z.string()),
  photo_file_id: z.string().nullable(),
  outstanding_balance: z.string(),
  is_archived: z.boolean(),
  last_txn_at: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
});

export const customerSchema = partySchema;
export const supplierSchema = partySchema;

export const customerFormSchema = z.object({
  name: z.string().trim().min(1, "Enter name").max(120, "Name is too long"),
  phone: z.string().trim().max(20, "Phone number is too long"),
  aliasesText: z.string().trim().max(300, "Aliases text is too long"),
});

export const aliasFormSchema = z.object({
  alias: z.string().trim().min(1, "Enter an alias or landmark").max(120, "Alias is too long"),
});

export const entityResolutionStatusSchema = z.enum(["matched", "ambiguous", "not_found"]);

export const customerResolutionResultSchema = z.object({
  status: entityResolutionStatusSchema,
  customer: customerSchema.nullable(),
  candidates: z.array(customerSchema),
  matched_by: z.string().nullable(),
});

export const supplierResolutionResultSchema = z.object({
  status: entityResolutionStatusSchema,
  supplier: supplierSchema.nullable(),
  candidates: z.array(supplierSchema),
  matched_by: z.string().nullable(),
});

export type Party = z.infer<typeof partySchema>;
export type Customer = z.infer<typeof customerSchema>;
export type Supplier = z.infer<typeof supplierSchema>;
export type CustomerFormValues = z.infer<typeof customerFormSchema>;
export type AliasFormValues = z.infer<typeof aliasFormSchema>;
export type CustomerResolutionResult = z.infer<typeof customerResolutionResultSchema>;
export type SupplierResolutionResult = z.infer<typeof supplierResolutionResultSchema>;

export interface PartyCreatePayload {
  name: string;
  phone?: string | null;
  aliases?: string[];
  photo_file_id?: string | null;
}

export type PartyUpdatePayload = Partial<PartyCreatePayload>;
export type CustomerCreatePayload = PartyCreatePayload;
export type CustomerUpdatePayload = PartyUpdatePayload;
export type SupplierCreatePayload = PartyCreatePayload;
export type SupplierUpdatePayload = PartyUpdatePayload;
