import { useMemo } from "react";
import { useAppAuth } from "@/hooks/use-app-auth";
import { createApiClient } from "@/lib/api";

export function useApi() {
  const { getToken } = useAppAuth();
  return useMemo(() => createApiClient(() => getToken()), [getToken]);
}
