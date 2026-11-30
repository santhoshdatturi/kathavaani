import { SignIn, SignUp } from "@clerk/react";
import { Link } from "react-router";
import { BrandLogo } from "@/components/brand-logo";
import { BrandWordmark } from "@/components/brand-wordmark";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { isClerkConfigured } from "@/lib/env";
import { AppErrorCode, ERROR_MESSAGES } from "@/lib/errors";

interface AuthPageProps {
  mode?: "sign-in" | "sign-up";
}

const AUTH_CARD_APPEARANCE = {
  elements: {
    cardBox: "rounded-xl shadow-none border border-border",
  },
} as const;

export function AuthPage({ mode = "sign-in" }: AuthPageProps) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="flex h-14 items-center justify-between border-b border-border px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2">
          <BrandLogo className="size-6 shrink-0" aria-hidden="true" />
          <BrandWordmark />
        </Link>
        <ThemeToggle />
      </header>

      <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-10">
        <div className="flex items-center gap-2.5">
          <BrandLogo className="size-8 shrink-0" aria-hidden="true" />
          <BrandWordmark className="text-xl" />
        </div>
        {isClerkConfigured ? (
          <div className="flex min-h-[420px] w-full justify-center">
            {mode === "sign-up" ? (
              <SignUp
                routing="path"
                path="/sign-up"
                signInUrl="/sign-in"
                appearance={AUTH_CARD_APPEARANCE}
              />
            ) : (
              <SignIn
                routing="path"
                path="/sign-in"
                signUpUrl="/sign-up"
                appearance={AUTH_CARD_APPEARANCE}
              />
            )}
          </div>
        ) : (
          <div className="w-full max-w-sm space-y-4 rounded-xl border border-border bg-card p-6 text-center">
            <h1 className="font-sans text-lg font-bold tracking-tighter">
              Authentication unavailable
            </h1>
            <p className="text-sm text-muted-foreground">
              {ERROR_MESSAGES[AppErrorCode.AUTHENTICATION_SERVICE_UNAVAILABLE]}
            </p>
            <Link to="/">
              <Button variant="outline" className="h-10 px-4 sm:h-9">
                Back to home
              </Button>
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
