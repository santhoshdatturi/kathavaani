import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useApi } from "@/hooks/use-api";
import { DASHBOARD_QUERY_KEY } from "@/hooks/use-dashboard";
import { showSafeMutationError } from "@/lib/toast";
import type {
  Customer,
  CustomerCreatePayload,
  CustomerUpdatePayload,
} from "@/lib/validations/customer";

export const CUSTOMERS_QUERY_KEY = ["customers"] as const;

export function useCustomers(query?: string, enabled = true) {
  const api = useApi();
  const normalizedQuery = query?.trim() ?? "";

  return useQuery({
    queryKey: [...CUSTOMERS_QUERY_KEY, normalizedQuery],
    queryFn: () => (normalizedQuery ? api.searchCustomers(normalizedQuery) : api.listCustomers()),
    enabled,
  });
}

export function useCustomer(customerId: string | undefined) {
  const api = useApi();

  return useQuery({
    queryKey: [...CUSTOMERS_QUERY_KEY, "detail", customerId],
    queryFn: () => api.getCustomer(customerId ?? ""),
    enabled: Boolean(customerId),
  });
}

export function useCreateCustomer() {
  const api = useApi();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CustomerCreatePayload) => api.createCustomer(payload),
    onSuccess: (created: Customer) => {
      void queryClient.invalidateQueries({ queryKey: CUSTOMERS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
      queryClient.setQueryData([...CUSTOMERS_QUERY_KEY, "detail", created.id], created);
    },
    onError: showSafeMutationError,
  });
}

export function useUpdateCustomer(customerId: string) {
  const api = useApi();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CustomerUpdatePayload) => api.updateCustomer(customerId, payload),
    onSuccess: (updated: Customer) => {
      void queryClient.invalidateQueries({ queryKey: CUSTOMERS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
      queryClient.setQueryData([...CUSTOMERS_QUERY_KEY, "detail", updated.id], updated);
    },
    onError: showSafeMutationError,
  });
}

export function useAddCustomerAlias(customerId: string) {
  const api = useApi();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (alias: string) => api.addCustomerAlias(customerId, alias),
    onSuccess: (updated: Customer) => {
      void queryClient.invalidateQueries({ queryKey: CUSTOMERS_QUERY_KEY });
      queryClient.setQueryData([...CUSTOMERS_QUERY_KEY, "detail", updated.id], updated);
    },
    onError: showSafeMutationError,
  });
}

export function useArchiveCustomer() {
  const api = useApi();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (customerId: string) => api.archiveCustomer(customerId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: CUSTOMERS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
    },
    onError: showSafeMutationError,
  });
}
