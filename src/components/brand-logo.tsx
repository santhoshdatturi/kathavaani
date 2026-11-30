import type { SVGProps } from "react";
import { cn } from "@/lib/utils";

export function BrandLogo({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      fill="none"
      role="img"
      aria-label="Khatha Vaani"
      className={cn("size-6 shrink-0 text-foreground", className)}
      {...props}
    >
      {/* Ledger book with spine and subtle page lines */}
      <rect
        x="3.5"
        y="5.5"
        width="14.5"
        height="21"
        rx="2.5"
        stroke="currentColor"
        strokeWidth="2.1"
      />
      <path d="M8 5.5V26.5" stroke="currentColor" strokeWidth="1.7" strokeOpacity="0.55" />
      <path
        d="M11 11.5H15M11 16H14"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeOpacity="0.65"
      />
      {/* Money-green curved sound arcs */}
      <path
        d="M21.5 11.5C24 14 24 18 21.5 20.5"
        className="text-primary"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M25.5 8C29.5 12 29.5 20 25.5 24"
        className="text-primary"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
