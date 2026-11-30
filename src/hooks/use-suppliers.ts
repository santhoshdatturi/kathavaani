import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useApi } from "@/hooks/use-api";
import { DASHBOARD_QUERY_KEY } from "@/hooks/use-dashboard";
import { showSafeMutationError } from "@/lib/toast";
import type {
  Supplier,
  SupplierCreatePayload,
  SupplierUpdatePayload,
} from "@/lib/validations/customer";

export const SUPPLIERS_QUERY_KEY = ["suppliers"] as const;

export function useSuppliers(query?: string, enabled = true) {
  const api = useApi();
  const normalizedQuery = query?.trim() ?? "";

  return useQuery({
    queryKey: [...SUPPLIERS_QUERY_KEY, normalizedQuery],
    queryFn: () => (normalizedQuery ? api.searchSuppliers(normalizedQuery) : api.listSuppliers()),
    enabled,
  });
}

export function useSupplier(supplierId: string | undefined) {
  const api = useApi();

  return useQuery({
    queryKey: [...SUPPLIERS_QUERY_KEY, "detail", supplierId],
    queryFn: () => api.getSupplier(supplierId ?? ""),
    enabled: Boolean(supplierId),
  });
}

export function useCreateSupplier() {
  const api = useApi();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: SupplierCreatePayload) => api.createSupplier(payload),
    onSuccess: (created: Supplier) => {
      void queryClient.invalidateQueries({ queryKey: SUPPLIERS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
      queryClient.setQueryData([...SUPPLIERS_QUERY_KEY, "detail", created.id], created);
    },
    onError: showSafeMutationError,
  });
}

export function useUpdateSupplier(supplierId: string) {
  const api = useApi();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: SupplierUpdatePayload) => api.updateSupplier(supplierId, payload),
    onSuccess: (updated: Supplier) => {
      void queryClient.invalidateQueries({ queryKey: SUPPLIERS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
      queryClient.setQueryData([...SUPPLIERS_QUERY_KEY, "detail", updated.id], updated);
    },
    onError: showSafeMutationError,
  });
}

export function useArchiveSupplier() {
  const api = useApi();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (supplierId: string) => api.archiveSupplier(supplierId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SUPPLIERS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
    },
    onError: showSafeMutationError,
  });
}
