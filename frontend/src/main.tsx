import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import { AppAuthProvider } from "@/components/app-auth-provider";
import { ClerkWithRouter } from "@/components/clerk-with-router";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
// === HACKATHON_TEST_MODE_START ===
import { isClerkConfigured, isTestMode } from "@/lib/env";
// === HACKATHON_TEST_MODE_END ===
import { AuthPage } from "@/pages/auth-page";
import { HomePage } from "@/pages/home-page";
import App from "./App";
import "./index.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Root element #root not found");
}

const appTree = (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      {/* === HACKATHON_TEST_MODE_START === */}
      {isClerkConfigured || isTestMode ? (
        <AppAuthProvider>
          <App />
        </AppAuthProvider>
      ) : (
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/sign-in/*" element={<AuthPage mode="sign-in" />} />
          <Route path="/sign-up/*" element={<AuthPage mode="sign-up" />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      )}
      {/* === HACKATHON_TEST_MODE_END === */}
      <Toaster position="top-right" />
    </TooltipProvider>
  </QueryClientProvider>
);

createRoot(rootElement).render(
  <StrictMode>
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <BrowserRouter>
        {/* === HACKATHON_TEST_MODE_START === */}
        {isClerkConfigured && !isTestMode ? <ClerkWithRouter>{appTree}</ClerkWithRouter> : appTree}
        {/* === HACKATHON_TEST_MODE_END === */}
      </BrowserRouter>
    </ThemeProvider>
  </StrictMode>,
);
