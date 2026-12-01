import type { ChangeEvent, ComponentProps } from "react";
import { formatIndianAmountInput, sanitizeAmountInput } from "@/lib/format";
import { cn } from "@/lib/utils";

interface RupeeAmountInputProps extends Omit<
  ComponentProps<"input">,
  "type" | "inputMode" | "value" | "onChange"
> {
  value: string;
  onValueChange: (value: string) => void;
  wrapperClassName?: string;
  symbolClassName?: string;
}

/**
 * Numeric-only rupee amount input with Indian comma formatting,
 * disabled browser suggestions, and a ₹ prefix that matches entered text color.
 */
export function RupeeAmountInput({
  value,
  onValueChange,
  wrapperClassName,
  symbolClassName,
  className,
  ...props
}: RupeeAmountInputProps) {
  const hasAmount = value.length > 0;

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const selectionStart = input.selectionStart;
    const rawNext = input.value;
    const charsBeforeCaret =
      selectionStart !== null ? sanitizeAmountInput(rawNext.slice(0, selectionStart)).length : null;
    const cleaned = sanitizeAmountInput(rawNext);
    onValueChange(cleaned);

    if (charsBeforeCaret !== null) {
      const nextFormatted = formatIndianAmountInput(cleaned);
      let targetPos = nextFormatted.length;
      let seen = 0;
      for (let i = 0; i < nextFormatted.length; i += 1) {
        if (seen === charsBeforeCaret) {
          targetPos = i;
          break;
        }
        if (nextFormatted[i] !== ",") {
          seen += 1;
        }
      }
      window.requestAnimationFrame(() => {
        input.setSelectionRange(targetPos, targetPos);
      });
    }
  }

  return (
    <div className={cn("relative", wrapperClassName)}>
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 font-sans text-sm font-bold transition-colors",
          hasAmount ? "text-foreground" : "text-muted-foreground",
          symbolClassName,
        )}
      >
        ₹
      </span>
      <input
        type="text"
        inputMode="decimal"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        value={formatIndianAmountInput(value)}
        onChange={handleChange}
        className={cn(
          "w-full rounded-xl border border-input bg-background pr-3 pl-7 font-sans text-sm font-bold tabular-nums text-foreground outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-destructive",
          className,
        )}
        {...props}
      />
    </div>
  );
}
