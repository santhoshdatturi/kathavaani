import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function BrandWordmark({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "select-none font-sans text-[15px] font-semibold leading-none tracking-[-0.025em] text-foreground",
        className,
      )}
      {...props}
    >
      Khatha <span className="text-primary">Vaani</span>
    </span>
  );
}
