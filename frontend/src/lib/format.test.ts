import { describe, expect, it } from "vite-plus/test";
import { formatIndianAmountInput, formatINR, sanitizeAmountInput } from "@/lib/format";

describe("formatINR", () => {
  it("formats numbers using Indian numbering commas", () => {
    expect(formatINR(100000)).toBe("₹1,00,000");
    expect(formatINR("123456.78")).toBe("₹1,23,456.78");
  });
});

describe("formatIndianAmountInput", () => {
  it("formats integer amounts with Indian commas", () => {
    expect(formatIndianAmountInput("")).toBe("");
    expect(formatIndianAmountInput("200")).toBe("200");
    expect(formatIndianAmountInput("1000")).toBe("1,000");
    expect(formatIndianAmountInput("100000")).toBe("1,00,000");
    expect(formatIndianAmountInput("1234567")).toBe("12,34,567");
  });

  it("preserves trailing decimal point and decimal digits", () => {
    expect(formatIndianAmountInput("1000.")).toBe("1,000.");
    expect(formatIndianAmountInput("1000.5")).toBe("1,000.5");
    expect(formatIndianAmountInput("100000.50")).toBe("1,00,000.50");
    expect(formatIndianAmountInput(".5")).toBe(".5");
  });

  it("re-formats inputs that already contain commas", () => {
    expect(formatIndianAmountInput("1,00,000")).toBe("1,00,000");
    expect(formatIndianAmountInput("100,000")).toBe("1,00,000");
  });

  it("leaves invalid non-numeric text unchanged for form validation", () => {
    expect(formatIndianAmountInput("abc")).toBe("abc");
    expect(formatIndianAmountInput("12.3.4")).toBe("12.3.4");
  });
});

describe("sanitizeAmountInput", () => {
  it("strips non-numeric characters and keeps only digits and one decimal up to 2 places", () => {
    expect(sanitizeAmountInput("1,200")).toBe("1200");
    expect(sanitizeAmountInput("₹1,234.56")).toBe("1234.56");
    expect(sanitizeAmountInput("12abc34")).toBe("1234");
    expect(sanitizeAmountInput("12.3.4")).toBe("12.34");
    expect(sanitizeAmountInput("99.999")).toBe("99.99");
    expect(sanitizeAmountInput("100.")).toBe("100.");
  });
});
