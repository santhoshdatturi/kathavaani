import { useEffect, useState } from "react";
import {
  ArrowRightIcon,
  BarChart3Icon,
  BellRingIcon,
  CheckIcon,
  EyeIcon,
  HistoryIcon,
  LanguagesIcon,
  LayersIcon,
  MenuIcon,
  MicIcon,
  ScaleIcon,
  ShieldCheckIcon,
  SmartphoneIcon,
  XIcon,
} from "lucide-react";
import { Link } from "react-router";
import { BrandLogo } from "@/components/brand-logo";
import { BrandWordmark } from "@/components/brand-wordmark";
import { HeroVoiceDemo } from "@/components/hero-voice-demo";
import { HomeBatchVoiceSection } from "@/components/home-batch-voice-section";
import { HomeDashboardSection } from "@/components/home-dashboard-section";
import { HomeDisambiguationSection } from "@/components/home-disambiguation-section";
import { HomeHistorySection } from "@/components/home-history-section";
import { HomeLedgerSection } from "@/components/home-ledger-section";
import { HomeRemindersSection } from "@/components/home-reminders-section";
import { HomeVisualGuideSection } from "@/components/home-visual-guide-section";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
// === HACKATHON_TEST_MODE_START ===
import { isTestMode } from "@/lib/env";
// === HACKATHON_TEST_MODE_END ===
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { id: "ledger", href: "#ledger", label: "Katha", icon: ScaleIcon },
  { id: "visual-guide", href: "#visual-guide", label: "Visual guide", icon: EyeIcon },
  { id: "batch-voice", href: "#batch-voice", label: "Batch", icon: LayersIcon },
  { id: "reminders", href: "#reminders", label: "QR reminders", icon: BellRingIcon },
  { id: "dashboard", href: "#dashboard", label: "Overview", icon: BarChart3Icon },
  { id: "history", href: "#history", label: "History", icon: HistoryIcon },
] as const;

const HERO_POINTS = [
  {
    icon: LanguagesIcon,
    label: "13 Indian languages, no typing",
  },
  {
    icon: ScaleIcon,
    label: "Customer credit & supplier payables",
  },
  {
    icon: MicIcon,
    label: "Voice note saved with every entry",
  },
] as const;

export function HomePage() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeSectionId, setActiveSectionId] = useState<string>("");

  // Highlight whichever section is currently centered in the viewport
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSectionId(entry.target.id);
          }
        }
      },
      { rootMargin: "-35% 0px -50% 0px", threshold: 0 },
    );

    for (const item of NAV_LINKS) {
      const el = document.getElementById(item.id);
      if (el) {
        observer.observe(el);
      }
    }

    return () => observer.disconnect();
  }, []);

  // Close mobile menu on Escape
  useEffect(() => {
    if (!isMobileMenuOpen) {
      return;
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsMobileMenuOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMobileMenuOpen]);

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link
            to="/"
            onClick={() => setIsMobileMenuOpen(false)}
            className="flex min-w-0 items-center gap-2"
          >
            <BrandLogo className="size-6 shrink-0" aria-hidden="true" />
            <BrandWordmark />
          </Link>

          <nav aria-label="Home sections" className="hidden items-center gap-4 lg:gap-5 md:flex">
            {NAV_LINKS.map((item) => {
              const Icon = item.icon;
              const isActive = activeSectionId === item.id;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex items-center gap-1.5 font-sans text-sm transition-colors",
                    isActive
                      ? "font-semibold text-primary"
                      : "font-medium text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </a>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            {/* === HACKATHON_TEST_MODE_START === */}
            {isTestMode ? (
              <Link to="/ledger">
                <Button variant="default" className="h-11 px-4 font-semibold sm:h-9">
                  Continue to App
                </Button>
              </Link>
            ) : (
              <Link to="/sign-in">
                <Button variant="default" className="h-11 px-4 font-semibold sm:h-9">
                  Sign in
                </Button>
              </Link>
            )}
            {/* === HACKATHON_TEST_MODE_END === */}
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-expanded={isMobileMenuOpen}
              aria-label={isMobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              className="size-11 rounded-xl md:hidden"
            >
              {isMobileMenuOpen ? (
                <XIcon className="size-5" aria-hidden="true" />
              ) : (
                <MenuIcon className="size-5" aria-hidden="true" />
              )}
            </Button>
          </div>
        </div>

        {isMobileMenuOpen && (
          <nav
            aria-label="Mobile sections"
            className="border-t border-border bg-background px-4 pt-3 pb-4 shadow-lg md:hidden"
          >
            <div className="space-y-1">
              {NAV_LINKS.map((item) => {
                const Icon = item.icon;
                const isActive = activeSectionId === item.id;
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={cn(
                      "flex min-h-11 items-center gap-3 rounded-xl px-3 font-sans text-sm font-medium transition-colors",
                      isActive
                        ? "bg-primary/10 font-semibold text-primary"
                        : "text-foreground hover:bg-muted/60",
                    )}
                  >
                    <Icon
                      className={cn(
                        "size-4 shrink-0",
                        isActive ? "text-primary" : "text-muted-foreground",
                      )}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </a>
                );
              })}
            </div>

            <div className="mt-3 border-t border-border pt-3">
              {/* === HACKATHON_TEST_MODE_START === */}
              {isTestMode ? (
                <Link to="/ledger" onClick={() => setIsMobileMenuOpen(false)} className="block">
                  <Button size="lg" className="min-h-12 w-full gap-2 rounded-xl font-semibold">
                    <span>Use Demo</span>
                    <ArrowRightIcon className="size-4" aria-hidden="true" />
                  </Button>
                </Link>
              ) : (
                <Link to="/sign-up" onClick={() => setIsMobileMenuOpen(false)} className="block">
                  <Button size="lg" className="min-h-12 w-full gap-2 rounded-xl font-semibold">
                    <span>Start your free katha</span>
                    <ArrowRightIcon className="size-4" aria-hidden="true" />
                  </Button>
                </Link>
              )}
              {/* === HACKATHON_TEST_MODE_END === */}
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1">
        <section className="relative overflow-hidden">
          {/* Subtle bottom-right brand watermark */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-2 bottom-2 select-none opacity-[0.07] dark:opacity-[0.06] sm:right-8 sm:bottom-6"
          >
            <BrandLogo className="size-64 -rotate-12 text-foreground/60 sm:size-80" />
          </div>

          <div className="relative mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16 lg:py-20">
            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
              {/* Left column */}
              <div className="min-w-0 space-y-6 lg:col-span-6">
                <div className="space-y-3.5">
                  <p className="font-sans text-xs font-semibold uppercase tracking-widest text-primary">
                    Speak • Glance • Approve
                  </p>

                  <h1 className="font-sans text-3xl leading-[1.08] font-bold tracking-tighter text-foreground sm:text-5xl">
                    Track credit easily, given or taken.
                  </h1>

                  <p className="max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
                    A voice-first katha app for customer credit and supplier payables. Speak
                    naturally, check the entry, and tap save.
                  </p>
                </div>

                <ul className="space-y-2.5">
                  {HERO_POINTS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <li
                        key={item.label}
                        className="flex items-center gap-2.5 text-sm font-medium text-foreground"
                      >
                        <Icon className="size-4 shrink-0 text-primary" aria-hidden="true" />
                        <span>{item.label}</span>
                      </li>
                    );
                  })}
                </ul>

                <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
                  {/* === HACKATHON_TEST_MODE_START === */}
                  {isTestMode ? (
                    <>
                      <Link to="/ledger" className="w-full sm:w-auto">
                        <Button
                          size="lg"
                          className="min-h-12 w-full gap-2 rounded-xl px-6 text-base font-semibold sm:w-auto"
                        >
                          <span>Use Demo</span>
                          <ArrowRightIcon className="size-4" aria-hidden="true" />
                        </Button>
                      </Link>
                      <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                        <CheckIcon className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                        <span>No sign-in required</span>
                      </span>
                    </>
                  ) : (
                    <>
                      <Link to="/sign-up" className="w-full sm:w-auto">
                        <Button
                          size="lg"
                          className="min-h-12 w-full gap-2 rounded-xl px-6 text-base font-semibold sm:w-auto"
                        >
                          <span>Start your free katha</span>
                          <ArrowRightIcon className="size-4" aria-hidden="true" />
                        </Button>
                      </Link>
                      <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                        <CheckIcon className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                        <span>Free to start</span>
                      </span>
                    </>
                  )}
                  {/* === HACKATHON_TEST_MODE_END === */}
                </div>
              </div>

              {/* Right column */}
              <div className="min-w-0 lg:col-span-6">
                <HeroVoiceDemo />
              </div>
            </div>
          </div>
        </section>

        <div id="ledger" className="scroll-mt-16">
          <HomeLedgerSection />
        </div>
        <div id="visual-guide" className="scroll-mt-16">
          <HomeVisualGuideSection />
        </div>
        <div id="batch-voice" className="scroll-mt-16">
          <HomeBatchVoiceSection />
        </div>
        <div id="name-match" className="scroll-mt-16">
          <HomeDisambiguationSection />
        </div>
        <div id="reminders" className="scroll-mt-16">
          <HomeRemindersSection />
        </div>
        <div id="dashboard" className="scroll-mt-16">
          <HomeDashboardSection />
        </div>
        <div id="history" className="scroll-mt-16">
          <HomeHistorySection />
        </div>

        {/* Closing CTA */}
        <section className="border-t border-border/70 py-14 sm:py-20">
          <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
            <h2 className="font-sans text-2xl font-bold tracking-tighter text-foreground sm:text-4xl">
              Ready to run your katha by voice?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Set up your shop in under a minute. Track customer credit, supplier payables, and
              payments without writing a single line.
            </p>
            <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
              {/* === HACKATHON_TEST_MODE_START === */}
              {isTestMode ? (
                <Link to="/ledger" className="w-full sm:w-auto">
                  <Button
                    size="lg"
                    className="min-h-12 w-full gap-2 rounded-xl px-6 text-base font-semibold sm:w-auto"
                  >
                    <span>Continue to Demo App</span>
                    <ArrowRightIcon className="size-4" aria-hidden="true" />
                  </Button>
                </Link>
              ) : (
                <>
                  <Link to="/sign-up" className="w-full sm:w-auto">
                    <Button
                      size="lg"
                      className="min-h-12 w-full gap-2 rounded-xl px-6 text-base font-semibold sm:w-auto"
                    >
                      <span>Start your free katha</span>
                      <ArrowRightIcon className="size-4" aria-hidden="true" />
                    </Button>
                  </Link>
                  <Link to="/sign-in" className="w-full sm:w-auto">
                    <Button
                      size="lg"
                      variant="outline"
                      className="min-h-12 w-full rounded-xl px-6 text-base font-semibold sm:w-auto"
                    >
                      Sign in
                    </Button>
                  </Link>
                </>
              )}
              {/* === HACKATHON_TEST_MODE_END === */}
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheckIcon className="size-4 shrink-0 text-primary" aria-hidden="true" />
                <span>Your voice notes and katha records stay private to your shop.</span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                <SmartphoneIcon className="size-4 shrink-0 text-primary" aria-hidden="true" />
                <span>Mobile app coming soon</span>
              </span>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6">
          <Link to="/" className="flex items-center gap-2">
            <BrandLogo className="size-5 shrink-0" aria-hidden="true" />
            <BrandWordmark />
          </Link>
          <p className="font-sans text-xs text-muted-foreground">
            Voice-first credit ledger for your shop.
          </p>
        </div>
      </footer>
    </div>
  );
}
