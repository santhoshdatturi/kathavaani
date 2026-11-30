import { useEffect, useRef } from "react";
import { useAuth } from "@clerk/react";
import { AlertCircleIcon, Loader2Icon } from "lucide-react";
import { Link, Navigate, Route, Routes } from "react-router";
import { AppShell } from "@/components/app-shell";
import { BrandLogo } from "@/components/brand-logo";
import { BrandWordmark } from "@/components/brand-wordmark";
import { CustomersView } from "@/components/customers-view";
import { OnboardingFlow } from "@/components/onboarding-flow";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { WorkspaceLayout } from "@/components/workspace-layout";
import { useApi } from "@/hooks/use-api";
import { usePreferences } from "@/hooks/use-preferences";
import { AuthPage } from "@/pages/auth-page";
import { CustomerDetailPage } from "@/pages/customer-detail-page";
import { DashboardPage } from "@/pages/dashboard-page";
import { HistoryPage } from "@/pages/history-page";
import { SettingsPage } from "@/pages/settings-page";
import { SupplierDetailPage } from "@/pages/supplier-detail-page";

function FullscreenLoading({ label }: { label: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background text-foreground">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
        <span>{label}</span>
      </div>
    </div>
  );
}

function SignedInGate({ crumbLabel, children }: { crumbLabel: string; children: React.ReactNode }) {
  const { data: preferences, isLoading, isError, refetch } = usePreferences(true);

  if (isLoading) {
    return (
      <AppShell crumbs={[{ label: crumbLabel }]}>
        <div className="flex min-h-[50vh] items-center justify-center">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
            <span>Loading preferences</span>
          </div>
        </div>
      </AppShell>
    );
  }

  if (isError || !preferences) {
    return (
      <AppShell crumbs={[{ label: crumbLabel }]}>
        <div className="mx-auto flex min-h-[50vh] w-full max-w-md items-center justify-center">
          <div className="w-full space-y-4 rounded-2xl border border-border bg-card p-6 text-center text-card-foreground shadow-xs">
            <AlertCircleIcon className="mx-auto size-8 text-destructive" aria-hidden="true" />
            <div className="space-y-1">
              <h2 className="text-base font-semibold">Could not load preferences</h2>
              <p className="text-sm text-muted-foreground">
                Please check your connection and try again.
              </p>
            </div>
            <Button onClick={() => refetch()} className="min-h-11 w-full rounded-xl">
              Retry
            </Button>
          </div>
        </div>
      </AppShell>
    );
  }

  if (!preferences.onboarding_completed) {
    return (
      <AppShell crumbs={[{ label: "Setup" }]}>
        <OnboardingFlow initialPreferences={preferences} mode="onboarding" />
      </AppShell>
    );
  }

  return children;
}

export function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="flex h-14 items-center justify-between border-b border-border px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2">
          <BrandLogo className="size-6 shrink-0" aria-hidden="true" />
          <BrandWordmark />
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link to="/sign-in">
            <Button variant="default" className="h-10 px-4 sm:h-9">
              Sign in
            </Button>
          </Link>
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-8">
        <div className="w-full max-w-md space-y-5 rounded-2xl border border-border bg-card p-6 text-center text-card-foreground shadow-xs sm:p-8">
          <div className="flex items-center justify-center gap-2.5">
            <BrandLogo className="size-8 shrink-0" aria-hidden="true" />
            <BrandWordmark className="text-xl" />
          </div>
          <div className="space-y-2">
            <h1 className="font-sans text-2xl font-bold tracking-tight">
              Voice-first credit ledger for your shop
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Speak naturally in Telugu, Hindi, Tamil, Kannada, English, or any supported Indian
              language to record customer credit and payments.
            </p>
          </div>
          <Link to="/sign-in" className="block">
            <Button size="lg" className="min-h-12 w-full rounded-xl text-base font-semibold">
              Sign in to get started
            </Button>
          </Link>
        </div>
      </main>
    </div>
  );
}

function App() {
  const { isLoaded: isAuthLoaded, isSignedIn, userId } = useAuth();
  const api = useApi();
  const syncedUserRef = useRef<string | null>(null);

  useEffect(() => {
    if (!import.meta.env.DEV || !isSignedIn || !userId) {
      return;
    }
    if (syncedUserRef.current === userId) {
      return;
    }
    syncedUserRef.current = userId;
    api.syncDevSession().catch(() => {
      // Dev fallback sync; production relies on Clerk webhooks
    });
  }, [api, isSignedIn, userId]);

  if (!isAuthLoaded) {
    return <FullscreenLoading label="Loading session" />;
  }

  return (
    <Routes>
      {isSignedIn ? (
        <Route element={<WorkspaceLayout />}>
          <Route path="/" element={<Navigate to="/ledger" replace />} />
          <Route
            path="/ledger"
            element={
              <SignedInGate crumbLabel="Ledger">
                <CustomersView />
              </SignedInGate>
            }
          />
          <Route
            path="/dashboard"
            element={
              <SignedInGate crumbLabel="Dashboard">
                <DashboardPage />
              </SignedInGate>
            }
          />
          <Route
            path="/history"
            element={
              <SignedInGate crumbLabel="History">
                <HistoryPage />
              </SignedInGate>
            }
          />
          <Route path="/customers/:customerId" element={<CustomerDetailPage />} />
          <Route path="/suppliers/:supplierId" element={<SupplierDetailPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/ledger" replace />} />
        </Route>
      ) : (
        <>
          <Route path="/" element={<HomePage />} />
          <Route path="/sign-in/*" element={<AuthPage mode="sign-in" />} />
          <Route path="/sign-up/*" element={<AuthPage mode="sign-up" />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </>
      )}
    </Routes>
  );
}

export default App;
