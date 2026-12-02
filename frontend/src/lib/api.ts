import { z } from "zod";
import { env } from "@/lib/env";
import { AppErrorCode, ERROR_MESSAGES, resolveSafeErrorMessage } from "@/lib/errors";
import {
  customerResolutionResultSchema,
  customerSchema,
  supplierResolutionResultSchema,
  supplierSchema,
  type Customer,
  type CustomerCreatePayload,
  type CustomerResolutionResult,
  type CustomerUpdatePayload,
  type Supplier,
  type SupplierCreatePayload,
  type SupplierResolutionResult,
  type SupplierUpdatePayload,
} from "@/lib/validations/customer";
import {
  dashboardHistorySchema,
  dashboardSummarySchema,
  type DashboardRecentTransaction,
  type DashboardSummary,
} from "@/lib/validations/dashboard";
import {
  downloadUrlResponseSchema,
  storedFileSchema,
  uploadUrlResponseSchema,
  type DownloadUrlResponse,
  type StorageScope,
  type StoredFile,
  type UploadUrlResponse,
} from "@/lib/validations/file";
import {
  userPreferencesSchema,
  type UserPreferences,
  type UserPreferencesUpdate,
} from "@/lib/validations/preferences";
import {
  customerTransactionSchema,
  supplierTransactionSchema,
  type CustomerTransaction,
  type CustomerTransactionCreatePayload,
  type SupplierTransaction,
  type SupplierTransactionCreatePayload,
} from "@/lib/validations/transaction";
import type { SupportedLanguageCode } from "@/lib/languages";
import {
  voiceCustomerExtractionSchema,
  voicePartyExtractionSchema,
  voiceReminderPayloadSchema,
  voiceResponseSchema,
  voiceSupplierExtractionSchema,
  type VoiceCustomerExtraction,
  type VoicePartyExtraction,
  type VoiceReminderPayload,
  type VoiceResponse,
  type VoiceSupplierExtraction,
} from "@/lib/validations/voice";

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(message: string, code: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
  }
}

const errorEnvelopeSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
});

export type TokenGetter = () => Promise<string | null>;

export function createApiClient(getToken: TokenGetter) {
  async function request<T>(
    path: string,
    options: RequestInit & { schema?: z.ZodType<T> } = {},
  ): Promise<T> {
    const token = await getToken();
    const headers = new Headers(options.headers);
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    if (options.body && !(options.body instanceof FormData) && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    let response: Response;
    try {
      response = await fetch(`${env.VITE_API_BASE_URL}${path}`, {
        ...options,
        headers,
      });
    } catch {
      throw new ApiError(ERROR_MESSAGES[AppErrorCode.NETWORK_ERROR], AppErrorCode.NETWORK_ERROR, 0);
    }

    if (!response.ok) {
      let code: string = AppErrorCode.REQUEST_FAILED;
      try {
        const parsed = errorEnvelopeSchema.safeParse(await response.json());
        if (parsed.success) {
          code = parsed.data.error.code;
        }
      } catch {
        // Fallback to HTTP status mapping
      }
      const safeMessage = resolveSafeErrorMessage(code, response.status);
      throw new ApiError(safeMessage, code, response.status);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    const data: unknown = await response.json();
    if (options.schema) {
      return options.schema.parse(data);
    }
    return data as T;
  }

  return {
    syncDevSession(): Promise<void> {
      return request<void>("/auth/session", { method: "POST" });
    },

    getMyPreferences(): Promise<UserPreferences> {
      return request("/me/preferences", {
        schema: userPreferencesSchema,
      });
    },

    updateMyPreferences(payload: UserPreferencesUpdate): Promise<UserPreferences> {
      return request("/me/preferences", {
        method: "PATCH",
        body: JSON.stringify(payload),
        schema: userPreferencesSchema,
      });
    },

    getDashboard(days = 14): Promise<DashboardSummary> {
      return request(`/dashboard?days=${days}`, {
        schema: dashboardSummarySchema,
      });
    },

    getHistory(options?: {
      partyKind?: "customer" | "supplier";
      limit?: number;
      offset?: number;
    }): Promise<DashboardRecentTransaction[]> {
      const params = new URLSearchParams();
      if (options?.partyKind) {
        params.set("party_kind", options.partyKind);
      }
      if (options?.limit !== undefined) {
        params.set("limit", String(options.limit));
      }
      if (options?.offset !== undefined) {
        params.set("offset", String(options.offset));
      }
      const qs = params.toString();
      return request(`/transactions${qs ? `?${qs}` : ""}`, {
        schema: dashboardHistorySchema,
      });
    },

    listCustomers(): Promise<Customer[]> {
      return request("/customers", {
        schema: z.array(customerSchema),
      });
    },

    searchCustomers(query: string): Promise<Customer[]> {
      const params = new URLSearchParams({ query: query.trim() });
      return request(`/customers/search?${params.toString()}`, {
        schema: z.array(customerSchema),
      });
    },

    getCustomer(customerId: string): Promise<Customer> {
      return request(`/customers/${customerId}`, {
        schema: customerSchema,
      });
    },

    createCustomer(payload: CustomerCreatePayload): Promise<Customer> {
      return request("/customers", {
        method: "POST",
        body: JSON.stringify(payload),
        schema: customerSchema,
      });
    },

    updateCustomer(customerId: string, payload: CustomerUpdatePayload): Promise<Customer> {
      return request(`/customers/${customerId}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
        schema: customerSchema,
      });
    },

    addCustomerAlias(customerId: string, alias: string): Promise<Customer> {
      return request(`/customers/${customerId}/aliases`, {
        method: "POST",
        body: JSON.stringify({ alias }),
        schema: customerSchema,
      });
    },

    archiveCustomer(customerId: string): Promise<void> {
      return request<void>(`/customers/${customerId}`, { method: "DELETE" });
    },

    resolveCustomer(query: string): Promise<CustomerResolutionResult> {
      return request("/customers/resolve", {
        method: "POST",
        body: JSON.stringify({ query }),
        schema: customerResolutionResultSchema,
      });
    },

    listSuppliers(): Promise<Supplier[]> {
      return request("/suppliers", {
        schema: z.array(supplierSchema),
      });
    },

    searchSuppliers(query: string): Promise<Supplier[]> {
      const params = new URLSearchParams({ query: query.trim() });
      return request(`/suppliers/search?${params.toString()}`, {
        schema: z.array(supplierSchema),
      });
    },

    getSupplier(supplierId: string): Promise<Supplier> {
      return request(`/suppliers/${supplierId}`, {
        schema: supplierSchema,
      });
    },

    createSupplier(payload: SupplierCreatePayload): Promise<Supplier> {
      return request("/suppliers", {
        method: "POST",
        body: JSON.stringify(payload),
        schema: supplierSchema,
      });
    },

    updateSupplier(supplierId: string, payload: SupplierUpdatePayload): Promise<Supplier> {
      return request(`/suppliers/${supplierId}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
        schema: supplierSchema,
      });
    },

    addSupplierAlias(supplierId: string, alias: string): Promise<Supplier> {
      return request(`/suppliers/${supplierId}/aliases`, {
        method: "POST",
        body: JSON.stringify({ alias }),
        schema: supplierSchema,
      });
    },

    archiveSupplier(supplierId: string): Promise<void> {
      return request<void>(`/suppliers/${supplierId}`, { method: "DELETE" });
    },

    resolveSupplier(query: string): Promise<SupplierResolutionResult> {
      return request("/suppliers/resolve", {
        method: "POST",
        body: JSON.stringify({ query }),
        schema: supplierResolutionResultSchema,
      });
    },

    listCustomerTransactions(customerId?: string): Promise<CustomerTransaction[]> {
      const params = new URLSearchParams();
      if (customerId) {
        params.set("customer_id", customerId);
      }
      const qs = params.toString();
      return request(`/transactions/customer${qs ? `?${qs}` : ""}`, {
        schema: z.array(customerTransactionSchema),
      });
    },

    createCustomerTransaction(
      payload: CustomerTransactionCreatePayload,
    ): Promise<CustomerTransaction> {
      return request("/transactions/customer", {
        method: "POST",
        body: JSON.stringify(payload),
        schema: customerTransactionSchema,
      });
    },

    createCustomerTransactionsBatch(
      items: CustomerTransactionCreatePayload[],
    ): Promise<CustomerTransaction[]> {
      return request("/transactions/customer/batch", {
        method: "POST",
        body: JSON.stringify({ items }),
        schema: z.array(customerTransactionSchema),
      });
    },

    listSupplierTransactions(supplierId?: string): Promise<SupplierTransaction[]> {
      const params = new URLSearchParams();
      if (supplierId) {
        params.set("supplier_id", supplierId);
      }
      const qs = params.toString();
      return request(`/transactions/supplier${qs ? `?${qs}` : ""}`, {
        schema: z.array(supplierTransactionSchema),
      });
    },

    createSupplierTransaction(
      payload: SupplierTransactionCreatePayload,
    ): Promise<SupplierTransaction> {
      return request("/transactions/supplier", {
        method: "POST",
        body: JSON.stringify(payload),
        schema: supplierTransactionSchema,
      });
    },

    createSupplierTransactionsBatch(
      items: SupplierTransactionCreatePayload[],
    ): Promise<SupplierTransaction[]> {
      return request("/transactions/supplier/batch", {
        method: "POST",
        body: JSON.stringify({ items }),
        schema: z.array(supplierTransactionSchema),
      });
    },

    extractCustomerVoice(customerId: string, audio: File): Promise<VoiceCustomerExtraction> {
      const formData = new FormData();
      formData.append("audio", audio);
      return request(`/voice/customers/${customerId}`, {
        method: "POST",
        body: formData,
        schema: voiceCustomerExtractionSchema,
      });
    },

    extractSupplierVoice(supplierId: string, audio: File): Promise<VoiceSupplierExtraction> {
      const formData = new FormData();
      formData.append("audio", audio);
      return request(`/voice/suppliers/${supplierId}`, {
        method: "POST",
        body: formData,
        schema: voiceSupplierExtractionSchema,
      });
    },

    extractVoice(audio: File): Promise<VoiceResponse> {
      const formData = new FormData();
      formData.append("audio", audio);
      return request("/voice", {
        method: "POST",
        body: formData,
        schema: voiceResponseSchema,
      });
    },

    extractPartyVoice(
      audio: File,
      partyKind: "customer" | "supplier" = "customer",
      currentState?: { name?: string; phone?: string; aliases?: string[] },
    ): Promise<VoicePartyExtraction> {
      const formData = new FormData();
      formData.append("audio", audio);
      if (currentState?.name?.trim()) {
        formData.append("current_name", currentState.name.trim());
      }
      if (currentState?.phone?.trim()) {
        formData.append("current_phone", currentState.phone.trim());
      }
      if (currentState?.aliases) {
        formData.append("current_aliases", JSON.stringify(currentState.aliases));
      }
      return request(`/voice/party?party_kind=${partyKind}`, {
        method: "POST",
        body: formData,
        schema: voicePartyExtractionSchema,
      });
    },

    draftReminders(payload: {
      customerIds: string[];
      tone?: "polite" | "firm";
      amountMode?: "open" | "specified" | "full";
      requestedAmount?: string;
      language?: SupportedLanguageCode;
    }): Promise<VoiceReminderPayload> {
      return request("/reminders/draft", {
        method: "POST",
        body: JSON.stringify({
          customer_ids: payload.customerIds,
          tone: payload.tone ?? "polite",
          ...(payload.amountMode ? { amount_mode: payload.amountMode } : {}),
          ...(payload.requestedAmount ? { requested_amount: payload.requestedAmount } : {}),
          ...(payload.language ? { language: payload.language } : {}),
        }),
        schema: voiceReminderPayloadSchema,
      });
    },

    listFiles(): Promise<StoredFile[]> {
      return request("/files", {
        schema: z.array(storedFileSchema),
      });
    },

    createUploadUrl(payload: {
      filename: string;
      mimeType: string;
      scope?: StorageScope;
    }): Promise<UploadUrlResponse> {
      return request("/files/upload-url", {
        method: "POST",
        body: JSON.stringify({
          filename: payload.filename,
          mime_type: payload.mimeType,
          scope: payload.scope ?? "uploads",
        }),
        schema: uploadUrlResponseSchema,
      });
    },

    getDownloadUrl(fileId: string): Promise<DownloadUrlResponse> {
      return request(`/files/${fileId}/download-url`, {
        schema: downloadUrlResponseSchema,
      });
    },

    deleteFile(fileId: string): Promise<void> {
      return request<void>(`/files/${fileId}`, { method: "DELETE" });
    },
  };
}

function buildSafeApiError(code: string, status: number): ApiError {
  return new ApiError(resolveSafeErrorMessage(code, status), code, status);
}

function mapUploadStatusError(status: number): ApiError {
  if (status === 403) {
    return buildSafeApiError(AppErrorCode.UPLOAD_FORBIDDEN, status);
  }
  if (status === 413) {
    return buildSafeApiError(AppErrorCode.FILE_TOO_LARGE, status);
  }
  if (status >= 500) {
    return buildSafeApiError(AppErrorCode.STORAGE_UNAVAILABLE, status);
  }
  return buildSafeApiError(AppErrorCode.UPLOAD_FAILED, status);
}

export function uploadFileToPresignedUrl(
  uploadUrl: string,
  file: File,
  onProgress?: (percent: number) => void,
  contentType?: string,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", uploadUrl, true);
    xhr.timeout = 120_000;
    xhr.setRequestHeader("Content-Type", contentType || file.type || "application/octet-stream");

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
        return;
      }
      reject(mapUploadStatusError(xhr.status));
    };

    xhr.onerror = () => reject(buildSafeApiError(AppErrorCode.NETWORK_ERROR, 0));
    xhr.ontimeout = () => reject(buildSafeApiError(AppErrorCode.UPLOAD_TIMEOUT, 0));
    xhr.onabort = () => reject(buildSafeApiError(AppErrorCode.UPLOAD_ABORTED, 0));

    xhr.send(file);
  });
}
