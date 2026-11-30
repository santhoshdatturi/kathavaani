import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { useWorkspaceHeaderSlot } from "@/hooks/use-workspace-header";

export interface BreadcrumbCrumb {
  label: string;
  to?: string;
}

interface AppShellProps {
  crumbs: BreadcrumbCrumb[];
  actions?: ReactNode;
  children: ReactNode;
}

export function AppShell({ crumbs, actions, children }: AppShellProps) {
  const headerSlot = useWorkspaceHeaderSlot();

  const headerContent = (
    <>
      <Breadcrumb className="min-w-0 flex-1 overflow-hidden">
        <BreadcrumbList className="flex-nowrap items-center overflow-hidden">
          {crumbs.map((crumb, index) => {
            const isLast = index === crumbs.length - 1;
            const hideParentOnMobile = crumbs.length > 1 && !isLast;
            return (
              <span
                key={`${crumb.label}-${index}`}
                className={
                  hideParentOnMobile
                    ? "hidden items-center gap-1.5 sm:inline-flex"
                    : "inline-flex min-w-0 items-center gap-1.5"
                }
              >
                {index > 0 ? (
                  <BreadcrumbSeparator className="hidden shrink-0 sm:inline-flex" />
                ) : null}
                <BreadcrumbItem className="min-w-0">
                  {isLast || !crumb.to ? (
                    <BreadcrumbPage className="block truncate text-xs font-medium">
                      {crumb.label}
                    </BreadcrumbPage>
                  ) : (
                    <BreadcrumbLink
                      render={<Link to={crumb.to} />}
                      className="shrink-0 whitespace-nowrap text-xs text-muted-foreground hover:text-foreground"
                    >
                      {crumb.label}
                    </BreadcrumbLink>
                  )}
                </BreadcrumbItem>
              </span>
            );
          })}
        </BreadcrumbList>
      </Breadcrumb>

      {actions ? (
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">{actions}</div>
      ) : null}
    </>
  );

  return (
    <>
      {headerSlot ? createPortal(headerContent, headerSlot) : null}
      {children}
    </>
  );
}
