import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useApi } from "@/hooks/use-api";
import { CUSTOMERS_QUERY_KEY } from "@/hooks/use-customers";
import { DASHBOARD_QUERY_KEY } from "@/hooks/use-dashboard";
import { SUPPLIERS_QUERY_KEY } from "@/hooks/use-suppliers";
import { showSafeMutationError } from "@/lib/toast";
import type {
  CustomerTransaction,
  CustomerTransactionCreatePayload,
  SupplierTransaction,
  SupplierTransactionCreatePayload,
} from "@/lib/validations/transaction";

export const CUSTOMER_TRANSACTIONS_QUERY_KEY = ["customer-transactions"] as const;
export const SUPPLIER_TRANSACTIONS_QUERY_KEY = ["supplier-transactions"] as const;

export function useCustomerTransactions(customerId: string | undefined) {
  const api = useApi();

  return useQuery({
    queryKey: [...CUSTOMER_TRANSACTIONS_QUERY_KEY, customerId ?? "all"],
    queryFn: () => api.listCustomerTransactions(customerId),
    enabled: Boolean(customerId),
  });
}

export function useCreateCustomerTransaction(customerId: string) {
  const api = useApi();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CustomerTransactionCreatePayload) =>
      api.createCustomerTransaction(payload),
    onSuccess: (created: CustomerTransaction) => {
      void queryClient.invalidateQueries({ queryKey: CUSTOMER_TRANSACTIONS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: CUSTOMERS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
      void queryClient.invalidateQueries({
        queryKey: [...CUSTOMERS_QUERY_KEY, "detail", created.customer_id],
      });
      void queryClient.invalidateQueries({
        queryKey: [...CUSTOMER_TRANSACTIONS_QUERY_KEY, customerId],
      });
    },
    onError: showSafeMutationError,
  });
}

export function useSupplierTransactions(supplierId: string | undefined) {
  const api = useApi();

  return useQuery({
    queryKey: [...SUPPLIER_TRANSACTIONS_QUERY_KEY, supplierId ?? "all"],
    queryFn: () => api.listSupplierTransactions(supplierId),
    enabled: Boolean(supplierId),
  });
}

export function useCreateSupplierTransaction(supplierId: string) {
  const api = useApi();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: SupplierTransactionCreatePayload) =>
      api.createSupplierTransaction(payload),
    onSuccess: (created: SupplierTransaction) => {
      void queryClient.invalidateQueries({ queryKey: SUPPLIER_TRANSACTIONS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: SUPPLIERS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
      void queryClient.invalidateQueries({
        queryKey: [...SUPPLIERS_QUERY_KEY, "detail", created.supplier_id],
      });
      void queryClient.invalidateQueries({
        queryKey: [...SUPPLIER_TRANSACTIONS_QUERY_KEY, supplierId],
      });
    },
    onError: showSafeMutationError,
  });
}
