import QRCode from "qrcode";

export interface UpiUriParams {
  upiId: string;
  shopName?: string | null;
  amount?: string | number | null;
  note?: string | null;
}

export function buildUpiPaymentUri({ upiId, shopName, amount, note }: UpiUriParams): string {
  const cleanUpi = upiId.trim();
  const cleanShop = shopName?.trim() || "Shop";
  const params = new URLSearchParams();
  params.set("pa", cleanUpi);
  params.set("pn", cleanShop);
  params.set("cu", "INR");

  if (amount !== undefined && amount !== null) {
    const parsed = typeof amount === "number" ? amount : Number.parseFloat(amount);
    if (Number.isFinite(parsed) && parsed > 0) {
      params.set("am", parsed.toFixed(2));
    }
  }
  if (note && note.trim()) {
    params.set("tn", note.trim().slice(0, 80));
  }
  return `upi://pay?${params.toString()}`;
}

export async function generateUpiQrDataUrl(upiUri: string): Promise<string> {
  return QRCode.toDataURL(upiUri, {
    width: 320,
    margin: 2,
    errorCorrectionLevel: "M",
    color: {
      dark: "#111827",
      light: "#ffffff",
    },
  });
}

export async function renderPaymentCardPngBlob(params: {
  upiUri: string;
  upiId: string;
  shopName?: string | null;
  customerName: string;
  amountFormatted: string | null;
  totalDueFormatted: string;
}): Promise<Blob> {
  const width = 640;
  const height = 820;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not create canvas context.");
  }

  // Card background
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);

  // Subtle top accent bar
  ctx.fillStyle = "#16a34a";
  ctx.fillRect(0, 0, width, 16);

  // Shop name heading
  ctx.fillStyle = "#111827";
  ctx.textAlign = "center";
  ctx.font = "700 32px system-ui, -apple-system, sans-serif";
  ctx.fillText(params.shopName?.trim() || "Khatha Vaani Pay", width / 2, 86, width - 80);

  // Customer & amount label
  ctx.fillStyle = "#6b7280";
  ctx.font = "500 22px system-ui, -apple-system, sans-serif";
  ctx.fillText(
    params.amountFormatted
      ? `Payment request for ${params.customerName}`
      : `${params.customerName} · Pending balance ${params.totalDueFormatted}`,
    width / 2,
    130,
    width - 80,
  );

  ctx.fillStyle = "#16a34a";
  ctx.font = "700 40px system-ui, -apple-system, sans-serif";
  ctx.fillText(params.amountFormatted ?? "Scan & Pay", width / 2, 188, width - 80);

  // QR Canvas block
  const qrSize = 420;
  const qrCanvas = document.createElement("canvas");
  await QRCode.toCanvas(qrCanvas, params.upiUri, {
    width: qrSize,
    margin: 2,
    errorCorrectionLevel: "M",
    color: {
      dark: "#111827",
      light: "#ffffff",
    },
  });
  const qrX = (width - qrSize) / 2;
  const qrY = 225;
  ctx.strokeStyle = "#e5e7eb";
  ctx.lineWidth = 2;
  ctx.strokeRect(qrX - 16, qrY - 16, qrSize + 32, qrSize + 32);
  ctx.drawImage(qrCanvas, qrX, qrY);

  // Footer UPI ID + instructions
  ctx.fillStyle = "#111827";
  ctx.font = "600 24px ui-monospace, SFMono-Regular, monospace";
  ctx.fillText(`UPI: ${params.upiId}`, width / 2, 712, width - 80);

  ctx.fillStyle = "#6b7280";
  ctx.font = "500 20px system-ui, -apple-system, sans-serif";
  ctx.fillText("Scan with GPay, PhonePe, Paytm or any UPI app", width / 2, 758, width - 80);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error("Could not encode payment QR image."));
      }
    }, "image/png");
  });
}

export function buildWhatsAppLink(phone: string | null | undefined, message: string): string {
  const digits = (phone ?? "").replaceAll(/\D/g, "");
  const formattedPhone = digits.length === 10 ? `91${digits}` : digits.length > 10 ? digits : "";
  const encodedText = encodeURIComponent(message);
  return formattedPhone
    ? `https://wa.me/${formattedPhone}?text=${encodedText}`
    : `https://wa.me/?text=${encodedText}`;
}
