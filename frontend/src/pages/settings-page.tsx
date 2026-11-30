import { Loader2Icon } from "lucide-react";
import { useNavigate } from "react-router";
import { AppShell } from "@/components/app-shell";
import { OnboardingFlow } from "@/components/onboarding-flow";
import { usePreferences } from "@/hooks/use-preferences";

export function SettingsPage() {
  const navigate = useNavigate();
  const { data: preferences, isLoading } = usePreferences(true);

  return (
    <AppShell crumbs={[{ label: "Ledger", to: "/ledger" }, { label: "Preferences" }]}>
      {isLoading || !preferences ? (
        <div className="mx-auto flex w-full max-w-4xl items-center gap-2 rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
          <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
          <span>Loading preferences</span>
        </div>
      ) : (
        <OnboardingFlow
          initialPreferences={preferences}
          mode="settings"
          onCompleted={() => navigate("/ledger")}
        />
      )}
    </AppShell>
  );
}
