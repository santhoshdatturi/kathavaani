import { type ReactNode, useCallback } from "react";
import { ClerkProvider } from "@clerk/react";
import { shadcn } from "@clerk/themes";
import { useNavigate } from "react-router";
import { env } from "@/lib/env";

interface ClerkWithRouterProps {
  children: ReactNode;
}

export function ClerkWithRouter({ children }: ClerkWithRouterProps) {
  const navigate = useNavigate();

  const handleClerkNavigate = useCallback(
    (to: string, replace: boolean) => {
      try {
        const url = new URL(to, window.location.origin);
        if (url.origin === window.location.origin) {
          void navigate(`${url.pathname}${url.search}${url.hash}`, { replace });
          return;
        }
        window.location.assign(url.href);
      } catch {
        void navigate(to, { replace });
      }
    },
    [navigate],
  );

  const routerPush = useCallback(
    (to: string) => handleClerkNavigate(to, false),
    [handleClerkNavigate],
  );
  const routerReplace = useCallback(
    (to: string) => handleClerkNavigate(to, true),
    [handleClerkNavigate],
  );

  return (
    <ClerkProvider
      publishableKey={env.VITE_CLERK_PUBLISHABLE_KEY}
      appearance={{ theme: shadcn }}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      afterSignOutUrl="/"
      routerPush={routerPush}
      routerReplace={routerReplace}
    >
      {children}
    </ClerkProvider>
  );
}
