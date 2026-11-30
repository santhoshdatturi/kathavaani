import { useQuery } from "@tanstack/react-query";
import { TruckIcon, UsersIcon } from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { getInitials } from "@/lib/format";
import { cn } from "@/lib/utils";

interface CustomerAvatarProps {
  name: string;
  photoFileId: string | null;
  size?: "md" | "lg";
  partyKindBadge?: "customer" | "supplier";
  className?: string;
}

const SIZE_CLASSES = {
  md: "size-11 text-sm",
  lg: "size-14 text-base",
} as const;

const BADGE_SIZE_CLASSES = {
  md: "size-5",
  lg: "size-5.5",
} as const;

const BADGE_ICON_CLASSES = {
  md: "size-2.5",
  lg: "size-3",
} as const;

export function CustomerAvatar({
  name,
  photoFileId,
  size = "md",
  partyKindBadge,
  className,
}: CustomerAvatarProps) {
  const api = useApi();

  const { data: downloadData } = useQuery({
    queryKey: ["files", "download-url", photoFileId],
    queryFn: () => api.getDownloadUrl(photoFileId ?? ""),
    enabled: Boolean(photoFileId),
    staleTime: 4 * 60_000,
    retry: false,
  });

  const avatar = downloadData?.downloadUrl ? (
    <img
      src={downloadData.downloadUrl}
      alt={name}
      className={cn(
        "block aspect-square shrink-0 rounded-full border border-border object-cover",
        SIZE_CLASSES[size],
        className,
      )}
    />
  ) : (
    <div
      aria-hidden="true"
      className={cn(
        "flex aspect-square shrink-0 items-center justify-center rounded-full border border-border/70 bg-muted font-sans font-semibold text-foreground",
        SIZE_CLASSES[size],
        className,
      )}
    >
      {getInitials(name)}
    </div>
  );

  if (!partyKindBadge) {
    return avatar;
  }

  const isSupplier = partyKindBadge === "supplier";
  const badgeLabel = isSupplier ? "Supplier" : "Customer";
  const BadgeIcon = isSupplier ? TruckIcon : UsersIcon;

  return (
    <div className="relative shrink-0">
      {avatar}
      <span
        title={badgeLabel}
        className={cn(
          "absolute -right-0.5 -bottom-0.5 flex items-center justify-center rounded-full border border-border bg-secondary text-secondary-foreground shadow-xs",
          BADGE_SIZE_CLASSES[size],
        )}
      >
        <BadgeIcon className={BADGE_ICON_CLASSES[size]} aria-hidden="true" />
        <span className="sr-only">{badgeLabel}</span>
      </span>
    </div>
  );
}
