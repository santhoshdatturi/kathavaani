import { useEffect, useState } from "react";
import { BellRingIcon, CheckIcon, QrCodeIcon, SendIcon } from "lucide-react";
import { formatINR } from "@/lib/format";
import { buildUpiPaymentUri, generateUpiQrDataUrl } from "@/lib/upi-qr";
import { cn } from "@/lib/utils";

type ReminderTone = "polite" | "firm";

const REMINDER_MESSAGES: Record<ReminderTone, string> = {
  polite:
    "Namaste Ramesh ji, a gentle reminder from Lakshmi Kirana. Your pending balance is ₹1,700. You can pay anytime using the UPI QR code.",
  firm: "Namaste Ramesh ji, your katha balance of ₹1,700 at Lakshmi Kirana is due. Please clear the payment today using the UPI QR code.",
};

export function HomeRemindersSection() {
  const [tone, setTone] = useState<ReminderTone>("polite");
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const uri = buildUpiPaymentUri({
      upiId: "lakshmi.kirana@upi",
      shopName: "Lakshmi Kirana",
      amount: 1700,
      note: "Katha due - Ramesh Kumar",
    });

    generateUpiQrDataUrl(uri)
      .then((url) => {
        if (active) {
          setQrDataUrl(url);
        }
      })
      .catch(() => {
        if (active) {
          setQrDataUrl(null);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="border-t border-border/70 py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left column */}
          <div className="min-w-0 space-y-5 lg:col-span-6">
            <div className="space-y-2.5">
              <p className="inline-flex items-center gap-2 font-sans text-xs font-semibold uppercase tracking-widest text-primary">
                <BellRingIcon className="size-3.5" aria-hidden="true" />
                <span>Collect faster</span>
              </p>
              <h2 className="font-sans text-2xl font-bold tracking-tighter text-foreground sm:text-4xl">
                Send clear reminders with UPI QR.
              </h2>
              <p className="max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
                Draft a polite or firm WhatsApp reminder in your customer&apos;s language, complete
                with a scan-and-pay QR code for the exact balance.
              </p>
            </div>

            <ul className="space-y-2.5">
              {[
                "Choose a polite or firm tone before sending",
                "Amount fills automatically into your UPI QR code",
                "Original voice note stays saved if anyone asks",
              ].map((point) => (
                <li
                  key={point}
                  className="flex items-center gap-2.5 text-sm font-medium text-foreground"
                >
                  <CheckIcon className="size-4 shrink-0 text-primary" aria-hidden="true" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Right column: reminder & QR preview */}
          <div className="min-w-0 lg:col-span-6">
            <div className="space-y-4 rounded-2xl bg-muted/35 p-4 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-sans text-xs font-medium text-muted-foreground">
                  Reminder tone
                </span>
                <div
                  role="tablist"
                  aria-label="Reminder tone"
                  className="inline-flex rounded-xl border border-border bg-muted/80 p-1"
                >
                  {(
                    [
                      { key: "polite", label: "Polite" },
                      { key: "firm", label: "Firm" },
                    ] as const
                  ).map((item) => {
                    const isSelected = tone === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={(event) => {
                          if (event.detail > 0) {
                            event.currentTarget.blur();
                          }
                          setTone(item.key);
                        }}
                        className={cn(
                          "min-h-10 rounded-lg px-3.5 text-xs font-semibold transition-colors sm:min-h-8",
                          isSelected
                            ? "bg-card text-foreground shadow-xs"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-sm sm:p-5">
                <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <img
                      src="/demo/demo-customer.jpg"
                      alt="Ramesh Kumar"
                      className="block aspect-square size-10 shrink-0 rounded-full border border-border object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-sans text-sm font-bold text-foreground">
                        Ramesh Kumar
                      </p>
                      <p className="font-sans text-xs text-muted-foreground">
                        Balance {formatINR(1700)}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 font-sans text-xs font-semibold text-primary">
                    <SendIcon className="size-3" aria-hidden="true" />
                    <span>WhatsApp</span>
                  </span>
                </div>

                <div className="mt-3.5 grid items-center gap-4 sm:grid-cols-[1fr_auto]">
                  <p className="rounded-xl bg-muted/50 p-3 font-sans text-xs leading-relaxed text-foreground sm:text-sm">
                    {REMINDER_MESSAGES[tone]}
                  </p>

                  <div className="flex flex-col items-center gap-1.5 justify-self-center rounded-xl border border-border bg-background p-2.5">
                    {qrDataUrl ? (
                      <img
                        src={qrDataUrl}
                        alt="Sample UPI QR code for ₹1,700"
                        className="size-24 rounded-lg"
                      />
                    ) : (
                      <div className="flex size-24 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                        <QrCodeIcon className="size-8" aria-hidden="true" />
                      </div>
                    )}
                    <span className="font-sans text-[11px] font-semibold tabular-nums text-foreground">
                      Pay {formatINR(1700)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
