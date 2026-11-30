import { describe, expect, it } from "vite-plus/test";
import { buildUpiPaymentUri, buildWhatsAppLink } from "@/lib/upi-qr";

describe("upi-qr helpers", () => {
  it("builds a standard NPCI UPI payment URI with 2-decimal INR amount", () => {
    const uri = buildUpiPaymentUri({
      upiId: " srisai@okicici ",
      shopName: "Sri Sai Kirana",
      amount: "1450.5",
      note: "Khata due - Ramesh",
    });

    expect(uri.startsWith("upi://pay?")).toBe(true);
    const params = new URLSearchParams(uri.slice("upi://pay?".length));
    expect(params.get("pa")).toBe("srisai@okicici");
    expect(params.get("pn")).toBe("Sri Sai Kirana");
    expect(params.get("cu")).toBe("INR");
    expect(params.get("am")).toBe("1450.50");
    expect(params.get("tn")).toBe("Khata due - Ramesh");
  });

  it("omits am from UPI URI when requested amount is null (open/partial mode)", () => {
    const uri = buildUpiPaymentUri({
      upiId: "srisai@okicici",
      shopName: "Sri Sai Kirana",
      amount: null,
      note: "Khata due - Ramesh",
    });

    const params = new URLSearchParams(uri.slice("upi://pay?".length));
    expect(params.get("pa")).toBe("srisai@okicici");
    expect(params.get("pn")).toBe("Sri Sai Kirana");
    expect(params.get("cu")).toBe("INR");
    expect(params.has("am")).toBe(false);
  });

  it("formats 10-digit Indian phone numbers cleanly in WhatsApp links", () => {
    const withPhone = buildWhatsAppLink("9876543210", "Pay ₹500");
    expect(withPhone).toBe("https://wa.me/919876543210?text=Pay%20%E2%82%B9500");

    const withoutPhone = buildWhatsAppLink(null, "Pay ₹500");
    expect(withoutPhone).toBe("https://wa.me/?text=Pay%20%E2%82%B9500");
  });
});
