import { useQuery } from "@tanstack/react-query";
import { useApi } from "@/hooks/use-api";

export const DASHBOARD_QUERY_KEY = ["dashboard"] as const;
export const HISTORY_QUERY_KEY = [...DASHBOARD_QUERY_KEY, "history"] as const;

export function useDashboard(days = 14, enabled = true) {
  const api = useApi();

  return useQuery({
    queryKey: [...DASHBOARD_QUERY_KEY, days],
    queryFn: () => api.getDashboard(days),
    enabled,
  });
}

export function useHistory(
  options?: {
    partyKind?: "customer" | "supplier";
    limit?: number;
    offset?: number;
  },
  enabled = true,
) {
  const api = useApi();

  return useQuery({
    queryKey: [
      ...HISTORY_QUERY_KEY,
      options?.partyKind ?? "all",
      options?.limit ?? 50,
      options?.offset ?? 0,
    ],
    queryFn: () => api.getHistory(options),
    enabled,
  });
}
