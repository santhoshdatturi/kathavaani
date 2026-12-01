import { useEffect, useId, useRef, useState } from "react";
import {
  AlertCircleIcon,
  BellRingIcon,
  CheckIcon,
  CopyIcon,
  DownloadIcon,
  Loader2Icon,
  SendIcon,
  StoreIcon,
  XIcon,
} from "lucide-react";
import { Link } from "react-router";
import { CustomerAvatar } from "@/components/customer-avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatINR } from "@/lib/format";
import { getSafeErrorMessage } from "@/lib/toast";
import {
  buildUpiPaymentUri,
  buildWhatsAppLink,
  generateUpiQrDataUrl,
  renderPaymentCardPngBlob,
} from "@/lib/upi-qr";
import { UPI_ID_REGEX } from "@/lib/validations/preferences";
import type { VoiceReminderPayload } from "@/lib/validations/voice";

interface PaymentReminderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialPayload: VoiceReminderPayload;
}

export function PaymentReminderDialog({
  open,
  onOpenChange,
  initialPayload,
}: PaymentReminderDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const entries = initialPayload.entries;
  const amountInputId = useId();
  const [activeIndex, setActiveIndex] = useState(0);
  const [qrAmounts, setQrAmounts] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      entries.map((e) => [
        e.customer.id,
        e.requested_amount ? e.requested_amount.replace(/\.00$/, "") : "",
      ]),
    ),
  );
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [isCopyingQr, setIsCopyingQr] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [copiedTextId, setCopiedTextId] = useState<string | null>(null);
  const [copiedQrId, setCopiedQrId] = useState<string | null>(null);
  const [sentIds, setSentIds] = useState<Record<string, boolean>>({});
  const [actionError, setActionError] = useState<string | null>(null);

  const activeEntry = entries[activeIndex] ?? entries[0];
  const activeCustomer = activeEntry?.customer;
  const activeBalance = activeCustomer
    ? Number.parseFloat(activeCustomer.outstanding_balance) || 0
    : 0;
  const qrAmountInput = activeCustomer ? (qrAmounts[activeCustomer.id] ?? "") : "";
  const trimmedQrInput = qrAmountInput.trim();
  const parsedRequested = /^\d+(\.\d{1,2})?$/.test(trimmedQrInput)
    ? Number.parseFloat(trimmedQrInput)
    : Number.NaN;
  const requestedAmount =
    Number.isFinite(parsedRequested) && parsedRequested > 0 ? parsedRequested : null;

  const cleanUpiId = (initialPayload.upi_id ?? "").trim();
  const cleanShopName = (initialPayload.shop_name ?? "").trim();
  const hasValidUpi = Boolean(cleanUpiId && UPI_ID_REGEX.test(cleanUpiId));

  const upiUri =
    hasValidUpi && activeCustomer
      ? buildUpiPaymentUri({
          upiId: cleanUpiId,
          shopName: cleanShopName || undefined,
          amount: requestedAmount,
          note: `Katha due - ${activeCustomer.name}`,
        })
      : null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    if (!upiUri) {
      return;
    }
    let cancelled = false;
    void generateUpiQrDataUrl(upiUri)
      .then((url) => {
        if (!cancelled) {
          setQrDataUrl(url);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setQrDataUrl(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [upiUri]);

  function handleDialogClose() {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = "";
    }
    onOpenChange(false);
  }

  async function handleCopyMessage() {
    if (!activeEntry) {
      return;
    }
    setActionError(null);
    try {
      await navigator.clipboard.writeText(activeEntry.message);
      setCopiedTextId(activeEntry.customer.id);
      window.setTimeout(() => setCopiedTextId(null), 1600);
    } catch {
      setActionError("Could not copy message.");
    }
  }

  async function buildCardFile(): Promise<{ blob: Blob; file: File } | null> {
    if (!upiUri || !activeCustomer) {
      return null;
    }
    const blob = await renderPaymentCardPngBlob({
      upiUri,
      upiId: cleanUpiId,
      shopName: cleanShopName || null,
      customerName: activeCustomer.name,
      amountFormatted: requestedAmount !== null ? formatINR(requestedAmount) : null,
      totalDueFormatted: formatINR(activeBalance),
    });
    const slug = activeCustomer.name.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-") || "customer";
    const file = new File([blob], `payment-qr-${slug}.png`, { type: "image/png" });
    return { blob, file };
  }

  async function handleCopyQrImage() {
    if (!activeCustomer || !upiUri || isCopyingQr) {
      return;
    }
    setActionError(null);
    setIsCopyingQr(true);
    try {
      const card = await buildCardFile();
      if (!card) {
        return;
      }
      if (typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) {
        setActionError("Direct image copy is not supported here — use Save PNG.");
        return;
      }
      await navigator.clipboard.write([new ClipboardItem({ "image/png": card.blob })]);
      setCopiedQrId(activeCustomer.id);
      window.setTimeout(() => setCopiedQrId(null), 1800);
    } catch {
      setActionError("Could not copy QR image — try Save PNG.");
    } finally {
      setIsCopyingQr(false);
    }
  }

  async function handleDownloadQr() {
    if (!activeCustomer || !upiUri) {
      return;
    }
    setActionError(null);
    try {
      const card = await buildCardFile();
      if (!card) {
        return;
      }
      const url = URL.createObjectURL(card.blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = card.file.name;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error: unknown) {
      setActionError(getSafeErrorMessage(error));
    }
  }

  async function handleSendWhatsApp() {
    if (!activeEntry || isSharing) {
      return;
    }
    setActionError(null);
    setIsSharing(true);
    try {
      if (hasValidUpi && upiUri && typeof navigator.share === "function") {
        const card = await buildCardFile();
        if (card && navigator.canShare?.({ files: [card.file] })) {
          await navigator.share({
            files: [card.file],
            text: activeEntry.message,
          });
          setSentIds((prev) => ({ ...prev, [activeEntry.customer.id]: true }));
          return;
        }
      }
      const waUrl = buildWhatsAppLink(activeEntry.customer.phone, activeEntry.message);
      window.open(waUrl, "_blank", "noopener,noreferrer");
      setSentIds((prev) => ({ ...prev, [activeEntry.customer.id]: true }));
    } catch (error: unknown) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }
      const waUrl = buildWhatsAppLink(activeEntry.customer.phone, activeEntry.message);
      window.open(waUrl, "_blank", "noopener,noreferrer");
      setSentIds((prev) => ({ ...prev, [activeEntry.customer.id]: true }));
    } finally {
      setIsSharing(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleDialogClose}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-border bg-card p-0 text-card-foreground shadow-lg backdrop:bg-background/75 backdrop:backdrop-blur-xs"
    >
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <BellRingIcon className="size-4.5" aria-hidden="true" />
          </div>
          <div>
            <h1 id={titleId} className="font-sans text-base font-bold tracking-tight">
              Payment reminder
            </h1>
            {entries.length > 1 && (
              <p className="text-xs text-muted-foreground">{entries.length} customers selected</p>
            )}
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => onOpenChange(false)}
          aria-label="Close reminder dialog"
          className="size-10 sm:size-8"
        >
          <XIcon className="size-4" aria-hidden="true" />
        </Button>
      </div>

      <div className="max-h-[75vh] space-y-3.5 overflow-y-auto p-4 sm:p-5">
        {entries.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {entries.map((entry, idx) => {
              const bal = Number.parseFloat(entry.customer.outstanding_balance) || 0;
              const isSelected = idx === activeIndex;
              const isDone = Boolean(sentIds[entry.customer.id]);
              return (
                <button
                  key={entry.customer.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-left transition-colors ${
                    isSelected
                      ? "border-primary bg-primary/10"
                      : "border-border bg-background hover:bg-accent"
                  }`}
                >
                  <CustomerAvatar
                    name={entry.customer.name}
                    photoFileId={entry.customer.photo_file_id}
                    size="md"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="max-w-28 truncate text-xs font-semibold text-foreground">
                        {entry.customer.name}
                      </span>
                      {isDone && (
                        <CheckIcon className="size-3 shrink-0 text-primary" aria-hidden="true" />
                      )}
                    </div>
                    <span className="font-sans text-[11px] font-bold text-primary tabular-nums">
                      {formatINR(bal)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {actionError && (
          <div className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive">
            <AlertCircleIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{actionError}</span>
          </div>
        )}

        {!activeCustomer ? (
          <div className="rounded-xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
            No customers with pending dues matched this reminder.
          </div>
        ) : (
          <>
            {/* Customer & balance header row */}
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <CustomerAvatar
                  name={activeCustomer.name}
                  photoFileId={activeCustomer.photo_file_id}
                  size="md"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {activeCustomer.name}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {activeCustomer.phone ?? "No phone saved"}
                  </p>
                </div>
              </div>
              <span className="shrink-0 font-sans text-lg font-bold text-primary tabular-nums">
                {formatINR(activeBalance)}
              </span>
            </div>

            {/* Standalone QR amount input */}
            {hasValidUpi && (
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-1">
                  <label htmlFor={amountInputId} className="text-xs font-medium text-foreground">
                    Amount in QR
                  </label>
                  <span className="text-[11px] text-muted-foreground">
                    Leave blank for any amount
                  </span>
                </div>
                <div className="relative">
                  <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 font-sans text-sm font-bold text-muted-foreground">
                    ₹
                  </span>
                  <Input
                    id={amountInputId}
                    type="text"
                    inputMode="decimal"
                    value={qrAmountInput}
                    placeholder="Any amount"
                    className="h-10 pr-3 pl-7 font-sans text-sm font-bold tabular-nums"
                    onChange={(e) => {
                      const val = e.target.value;
                      setQrAmounts((prev) => ({
                        ...prev,
                        [activeCustomer.id]: val,
                      }));
                    }}
                  />
                </div>
              </div>
            )}

            {/* Scannable UPI QR card */}
            {hasValidUpi ? (
              <div className="flex flex-col items-center rounded-xl border border-border bg-background p-4 text-center">
                {cleanShopName && (
                  <p className="mb-2.5 text-sm font-bold text-foreground">{cleanShopName}</p>
                )}

                <div className="overflow-hidden rounded-xl border border-border bg-white p-2.5 shadow-2xs">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={
                        requestedAmount !== null
                          ? `UPI payment QR for ${formatINR(requestedAmount)}`
                          : `Open-amount UPI payment QR for ${activeCustomer.name}`
                      }
                      className="size-36 object-contain sm:size-40"
                    />
                  ) : (
                    <div className="flex size-36 items-center justify-center sm:size-40">
                      <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
                    </div>
                  )}
                </div>

                <p className="mt-2.5 font-mono text-xs font-semibold text-foreground">
                  {cleanUpiId}
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-muted-foreground">
                  {requestedAmount !== null
                    ? `QR amount: ${formatINR(requestedAmount)}`
                    : "Any amount · Customer enters amount on scan"}
                </p>

                <div className="mt-3 flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!qrDataUrl || isCopyingQr}
                    onClick={() => void handleCopyQrImage()}
                    className="h-9 gap-1.5 rounded-lg px-3 sm:h-7 sm:px-2.5 sm:text-xs"
                  >
                    {copiedQrId === activeCustomer.id ? (
                      <>
                        <CheckIcon className="size-3.5 text-primary" aria-hidden="true" />
                        <span>Copied QR</span>
                      </>
                    ) : (
                      <>
                        <CopyIcon className="size-3.5" aria-hidden="true" />
                        <span>Copy QR</span>
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!qrDataUrl}
                    onClick={() => void handleDownloadQr()}
                    className="h-9 gap-1.5 rounded-lg px-3 sm:h-7 sm:px-2.5 sm:text-xs"
                  >
                    <DownloadIcon className="size-3.5" aria-hidden="true" />
                    <span>Save PNG</span>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-border bg-background px-4 py-3">
                <div className="flex items-center gap-2.5 text-xs text-muted-foreground">
                  <StoreIcon className="size-4 shrink-0 text-primary" aria-hidden="true" />
                  <span>Add your UPI ID in Preferences to attach a payment QR.</span>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  render={<Link to="/settings" />}
                  onClick={() => onOpenChange(false)}
                  className="h-9 shrink-0 rounded-lg px-3 sm:h-7 sm:px-2.5 sm:text-xs"
                >
                  Setup
                </Button>
              </div>
            )}

            {/* Read-only localized message */}
            <div className="rounded-xl border border-border bg-background p-3.5">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Message
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => void handleCopyMessage()}
                  className="h-8 gap-1.5 rounded-lg px-2.5 text-xs text-muted-foreground hover:text-foreground sm:h-7"
                >
                  {copiedTextId === activeCustomer.id ? (
                    <>
                      <CheckIcon className="size-3 text-primary" aria-hidden="true" />
                      <span className="text-primary">Copied</span>
                    </>
                  ) : (
                    <>
                      <CopyIcon className="size-3" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </Button>
              </div>
              <p className="text-sm leading-relaxed text-foreground select-text">
                {activeEntry.message}
              </p>
            </div>
          </>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border px-4 py-3.5 sm:px-5 sm:py-4">
        <Button
          type="button"
          variant="outline"
          onClick={() => onOpenChange(false)}
          className="min-h-11 sm:min-h-9"
        >
          Close
        </Button>
        {activeEntry && (
          <Button
            type="button"
            disabled={isSharing}
            onClick={() => void handleSendWhatsApp()}
            className="min-h-11 gap-1.5 sm:min-h-9"
          >
            {isSharing ? (
              <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <SendIcon className="size-4" aria-hidden="true" />
            )}
            <span>Send via WhatsApp</span>
          </Button>
        )}
      </div>
    </dialog>
  );
}
