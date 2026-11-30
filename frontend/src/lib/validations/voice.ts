import { z } from "zod";
import {
  customerResolutionResultSchema,
  customerSchema,
  supplierResolutionResultSchema,
} from "@/lib/validations/customer";
import {
  customerTransactionTypeSchema,
  supplierTransactionTypeSchema,
} from "@/lib/validations/transaction";

export const voiceActionSchema = z.enum([
  "customer_transaction",
  "supplier_transaction",
  "create_customer",
  "create_supplier",
  "create_party",
  "search_customer",
  "search_supplier",
  "search_party",
  "payment_request",
  "batch",
  "unknown",
]);

export const voiceCustomerTransactionDataSchema = z.object({
  type: customerTransactionTypeSchema.nullable(),
  amount: z.string().nullable(),
});

export const voiceSupplierTransactionDataSchema = z.object({
  type: supplierTransactionTypeSchema.nullable(),
  amount: z.string().nullable(),
});

export const voicePartyDetailsSchema = z.object({
  name: z.string().nullable(),
  phone: z.string().nullable(),
  clear_phone: z.boolean(),
  aliases_text: z.string().nullable(),
});

export const voiceReminderCustomerEntrySchema = z.object({
  customer: customerSchema,
  requested_amount: z.string().nullable(),
  message: z.string(),
});

export const voiceReminderPayloadSchema = z.object({
  mode: z.enum(["single", "filtered"]),
  amount_mode: z.enum(["open", "specified", "full"]),
  tone: z.enum(["polite", "firm"]),
  min_amount: z.string().nullable(),
  top_n: z.number().nullable(),
  shop_name: z.string().nullable(),
  upi_id: z.string().nullable(),
  entries: z.array(voiceReminderCustomerEntrySchema),
});

export const voiceCustomerExtractionSchema = z.object({
  action: voiceActionSchema,
  transaction: voiceCustomerTransactionDataSchema.nullable(),
  reminder: voiceReminderPayloadSchema.nullable(),
  error_message: z.string().nullable(),
});

export const voiceSupplierExtractionSchema = z.object({
  action: voiceActionSchema,
  transaction: voiceSupplierTransactionDataSchema.nullable(),
  error_message: z.string().nullable(),
});

export const voicePartyExtractionSchema = z.object({
  action: voiceActionSchema,
  party_details: voicePartyDetailsSchema.nullable(),
  error_message: z.string().nullable(),
});

export const voiceBatchItemSchema = z.object({
  action: voiceActionSchema,
  party_query: z.string().nullable(),
  customer_transaction: voiceCustomerTransactionDataSchema.nullable(),
  supplier_transaction: voiceSupplierTransactionDataSchema.nullable(),
  customer_resolution: customerResolutionResultSchema.nullable(),
  supplier_resolution: supplierResolutionResultSchema.nullable(),
});

export const voiceResponseSchema = z.object({
  action: voiceActionSchema,
  party_query: z.string().nullable(),
  customer_transaction: voiceCustomerTransactionDataSchema.nullable(),
  supplier_transaction: voiceSupplierTransactionDataSchema.nullable(),
  customer_resolution: customerResolutionResultSchema.nullable(),
  supplier_resolution: supplierResolutionResultSchema.nullable(),
  party_details: voicePartyDetailsSchema.nullable(),
  batch_items: z.array(voiceBatchItemSchema),
  reminder: voiceReminderPayloadSchema.nullable(),
  error_message: z.string().nullable(),
});

export type VoiceAction = z.infer<typeof voiceActionSchema>;
export type VoicePartyDetails = z.infer<typeof voicePartyDetailsSchema>;
export type VoiceBatchItem = z.infer<typeof voiceBatchItemSchema>;
export type VoiceReminderCustomerEntry = z.infer<typeof voiceReminderCustomerEntrySchema>;
export type VoiceReminderPayload = z.infer<typeof voiceReminderPayloadSchema>;
export type VoiceCustomerExtraction = z.infer<typeof voiceCustomerExtractionSchema>;
export type VoiceSupplierExtraction = z.infer<typeof voiceSupplierExtractionSchema>;
export type VoicePartyExtraction = z.infer<typeof voicePartyExtractionSchema>;
export type VoiceResponse = z.infer<typeof voiceResponseSchema>;
