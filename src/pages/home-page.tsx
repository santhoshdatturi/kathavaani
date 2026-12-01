import { ArrowRightIcon, CheckIcon, LanguagesIcon, MicIcon, ScaleIcon } from "lucide-react";
import { Link } from "react-router";
import { BrandLogo } from "@/components/brand-logo";
import { BrandWordmark } from "@/components/brand-wordmark";
import { HeroVoiceDemo } from "@/components/hero-voice-demo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";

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
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link to="/" className="flex min-w-0 items-center gap-2">
            <BrandLogo className="size-6 shrink-0" aria-hidden="true" />
            <BrandWordmark />
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            <Link to="/sign-in">
              <Button variant="default" className="h-11 px-4 font-semibold sm:h-9">
                Sign in
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="relative overflow-hidden">
          {/* Subtle bottom-right brand watermark */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -bottom-10 select-none opacity-[0.07] dark:opacity-[0.06] sm:-right-8 sm:-bottom-12"
          >
            <BrandLogo className="size-64 -rotate-12 text-foreground/60 sm:size-80" />
          </div>

          <div className="relative mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16 lg:py-20">
            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
              {/* Left column */}
              <div className="min-w-0 space-y-6 lg:col-span-6">
                <div className="space-y-3.5">
                  <p className="font-mono text-xs font-semibold uppercase tracking-widest text-primary">
                    Speak • Glance • Approve
                  </p>

                  <h1 className="font-sans text-3xl leading-[1.08] font-bold tracking-tighter text-foreground sm:text-5xl">
                    Track credit easily, given or taken.
                  </h1>

                  <p className="max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
                    A voice-first khata app for customer credit and supplier payables. Speak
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
                  <Link to="/sign-up" className="w-full sm:w-auto">
                    <Button
                      size="lg"
                      className="min-h-12 w-full gap-2 rounded-xl px-6 text-base font-semibold sm:w-auto"
                    >
                      <span>Start your free khata</span>
                      <ArrowRightIcon className="size-4" aria-hidden="true" />
                    </Button>
                  </Link>
                  <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                    <CheckIcon className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                    <span>Free to start</span>
                  </span>
                </div>
              </div>

              {/* Right column */}
              <div className="min-w-0 lg:col-span-6">
                <HeroVoiceDemo />
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
