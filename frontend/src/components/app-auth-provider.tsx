import { useMemo, type ReactNode } from "react";
import { useAuth } from "@clerk/react";
import { AppAuthContext, type AppAuthState } from "@/hooks/use-app-auth";
// === HACKATHON_TEST_MODE_START ===
import { isTestMode, TEST_MODE_TOKEN, TEST_MODE_USER_ID } from "@/lib/env";
// === HACKATHON_TEST_MODE_END ===

function ClerkAppAuthProvider({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn, userId, getToken } = useAuth();
  const value = useMemo<AppAuthState>(
    () => ({
      isLoaded,
      isSignedIn: Boolean(isSignedIn),
      userId: userId ?? null,
      getToken: () => getToken(),
    }),
    [isLoaded, isSignedIn, userId, getToken],
  );
  return <AppAuthContext.Provider value={value}>{children}</AppAuthContext.Provider>;
}

// === HACKATHON_TEST_MODE_START ===
const TEST_MODE_AUTH_STATE: AppAuthState = {
  isLoaded: true,
  isSignedIn: true,
  userId: TEST_MODE_USER_ID,
  getToken: () => Promise.resolve(TEST_MODE_TOKEN),
};

function TestModeAppAuthProvider({ children }: { children: ReactNode }) {
  return <AppAuthContext.Provider value={TEST_MODE_AUTH_STATE}>{children}</AppAuthContext.Provider>;
}
// === HACKATHON_TEST_MODE_END ===

export function AppAuthProvider({ children }: { children: ReactNode }) {
  // === HACKATHON_TEST_MODE_START ===
  if (isTestMode) {
    return <TestModeAppAuthProvider>{children}</TestModeAppAuthProvider>;
  }
  // === HACKATHON_TEST_MODE_END ===
  return <ClerkAppAuthProvider>{children}</ClerkAppAuthProvider>;
}
