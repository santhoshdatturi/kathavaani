import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useApi } from "@/hooks/use-api";
import { ApiError } from "@/lib/api";
import { AppErrorCode, ERROR_MESSAGES } from "@/lib/errors";
import type { UserPreferences, UserPreferencesUpdate } from "@/lib/validations/preferences";

export const PREFERENCES_QUERY_KEY = ["me", "preferences"] as const;

export function usePreferences(enabled = true) {
  const api = useApi();

  return useQuery({
    queryKey: PREFERENCES_QUERY_KEY,
    queryFn: () => api.getMyPreferences(),
    enabled,
  });
}

export function useUpdatePreferences() {
  const api = useApi();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UserPreferencesUpdate) => api.updateMyPreferences(payload),
    onSuccess: (updated: UserPreferences) => {
      queryClient.setQueryData(PREFERENCES_QUERY_KEY, updated);
    },
    onError: (error: unknown) => {
      const message =
        error instanceof ApiError ? error.message : ERROR_MESSAGES[AppErrorCode.REQUEST_FAILED];
      toast.error(message);
    },
  });
}
