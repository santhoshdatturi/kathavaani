import { useEffect, useRef } from "react";
import { AlertCircleIcon, Loader2Icon } from "lucide-react";
import { Navigate, Route, Routes } from "react-router";
import { useAppAuth } from "@/hooks/use-app-auth";
import { AppShell } from "@/components/app-shell";
import { CustomersView } from "@/components/customers-view";
import { OnboardingFlow } from "@/components/onboarding-flow";
import { Button } from "@/components/ui/button";
import { WorkspaceLayout } from "@/components/workspace-layout";
import { useApi } from "@/hooks/use-api";
import { usePreferences } from "@/hooks/use-preferences";
// === HACKATHON_TEST_MODE_START ===
import { isTestMode } from "@/lib/env";
// === HACKATHON_TEST_MODE_END ===
import { AuthPage } from "@/pages/auth-page";
import { CustomerDetailPage } from "@/pages/customer-detail-page";
import { DashboardPage } from "@/pages/dashboard-page";
import { HistoryPage } from "@/pages/history-page";
import { HomePage } from "@/pages/home-page";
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

function App() {
  const { isLoaded: isAuthLoaded, isSignedIn, userId } = useAppAuth();
  const api = useApi();
  const syncedUserRef = useRef<string | null>(null);

  useEffect(() => {
    // === HACKATHON_TEST_MODE_START ===
    if ((!import.meta.env.DEV && !isTestMode) || !isSignedIn || !userId) {
      // === HACKATHON_TEST_MODE_END ===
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
        <>
          {/* === HACKATHON_TEST_MODE_START === */}
          {isTestMode && (
            <>
              <Route path="/" element={<HomePage />} />
              <Route path="/sign-in/*" element={<Navigate to="/ledger" replace />} />
              <Route path="/sign-up/*" element={<Navigate to="/ledger" replace />} />
            </>
          )}
          {/* === HACKATHON_TEST_MODE_END === */}
          <Route element={<WorkspaceLayout />}>
            {/* === HACKATHON_TEST_MODE_START === */}
            {!isTestMode && <Route path="/" element={<Navigate to="/ledger" replace />} />}
            {/* === HACKATHON_TEST_MODE_END === */}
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
        </>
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
