const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const inrIntegerFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
});

export function formatINR(value: string | number): string {
  const numeric = typeof value === "number" ? value : Number.parseFloat(value);
  if (!Number.isFinite(numeric)) {
    return "₹0";
  }
  return inrFormatter.format(numeric);
}

export function sanitizeAmountInput(value: string): string {
  const digitsAndDots = value.replace(/[^0-9.]/g, "");
  const dotIndex = digitsAndDots.indexOf(".");
  if (dotIndex === -1) {
    return digitsAndDots;
  }
  const intPart = digitsAndDots.slice(0, dotIndex);
  const decPart = digitsAndDots
    .slice(dotIndex + 1)
    .replace(/\./g, "")
    .slice(0, 2);
  return `${intPart}.${decPart}`;
}

export function formatIndianAmountInput(value: string): string {
  const cleaned = value.replace(/,/g, "");
  if (cleaned === "") {
    return "";
  }
  if (!/^\d*(\.\d*)?$/.test(cleaned)) {
    return value;
  }
  const dotIndex = cleaned.indexOf(".");
  const intPart = dotIndex === -1 ? cleaned : cleaned.slice(0, dotIndex);
  const decPart = dotIndex === -1 ? "" : cleaned.slice(dotIndex);
  if (intPart === "") {
    return decPart;
  }
  const formattedInt = inrIntegerFormatter.format(BigInt(intPart));
  return `${formattedInt}${decPart}`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "?";
  }
  const first = parts[0]?.[0] ?? "";
  const second = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return `${first}${second}`.toUpperCase();
}
