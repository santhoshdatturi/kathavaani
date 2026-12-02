import { UserButton } from "@clerk/react";
import {
  HistoryIcon,
  LayoutDashboardIcon,
  Settings2Icon,
  UserIcon,
  UsersIcon,
} from "lucide-react";
import { Link, useLocation } from "react-router";
import { BrandLogo } from "@/components/brand-logo";
import { BrandWordmark } from "@/components/brand-wordmark";
import { ThemeToggle } from "@/components/theme-toggle";
import { Separator } from "@/components/ui/separator";
// === HACKATHON_TEST_MODE_START ===
import { isTestMode } from "@/lib/env";
// === HACKATHON_TEST_MODE_END ===
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

const NAV_ITEMS = [
  {
    title: "Ledger",
    to: "/ledger",
    icon: UsersIcon,
  },
  {
    title: "Dashboard",
    to: "/dashboard",
    icon: LayoutDashboardIcon,
  },
  {
    title: "History",
    to: "/history",
    icon: HistoryIcon,
  },
  {
    title: "Preferences",
    to: "/settings",
    icon: Settings2Icon,
  },
] as const;

export function AppSidebar() {
  const { pathname } = useLocation();

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="flex h-14 shrink-0 flex-row items-center gap-2 overflow-hidden border-b border-sidebar-border px-4 py-0 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-2 md:h-12 md:px-3">
        <Link
          to="/ledger"
          aria-label="Katha Vaani"
          className="flex min-w-0 items-center gap-2.5 text-sidebar-foreground md:gap-2"
        >
          <BrandLogo className="size-7 shrink-0 md:size-6" aria-hidden="true" />
          <BrandWordmark
            className="shrink-0 whitespace-nowrap! text-sidebar-foreground transition-opacity duration-200 group-data-[collapsible=icon]:pointer-events-none group-data-[collapsible=icon]:w-0 group-data-[collapsible=icon]:overflow-hidden group-data-[collapsible=icon]:opacity-0"
            aria-hidden="true"
          />
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup className="p-3 md:p-2">
          <SidebarGroupLabel className="h-9 px-3 font-mono text-xs uppercase tracking-widest text-muted-foreground md:h-8 md:px-2 md:text-[10px]">
            Workspace
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1.5 md:gap-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive =
                  pathname === item.to ||
                  (item.to === "/ledger" &&
                    (pathname.startsWith("/customers/") || pathname.startsWith("/suppliers/")));
                return (
                  <SidebarMenuItem key={item.to}>
                    <SidebarMenuButton
                      isActive={isActive}
                      tooltip={item.title}
                      render={<Link to={item.to} />}
                      className="h-12 gap-3 px-3.5 text-base [&_svg]:size-5 md:h-9 md:gap-2 md:px-3 md:text-sm md:[&_svg]:size-4"
                    >
                      <Icon aria-hidden="true" />
                      <span className="whitespace-nowrap">{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="overflow-hidden border-t border-sidebar-border px-3.5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:px-2.5 md:py-2">
        <div className="flex min-h-12 w-full items-center justify-between gap-2 group-data-[collapsible=icon]:justify-center md:h-8 md:min-h-0">
          <div className="flex min-w-0 flex-1 items-center overflow-hidden group-data-[collapsible=icon]:flex-none group-data-[collapsible=icon]:justify-center">
            {/* === HACKATHON_TEST_MODE_START === */}
            {isTestMode ? (
              <div className="flex min-h-11 w-full items-center justify-between gap-2.5 rounded-md px-1.5 py-1.5 group-data-[collapsible=icon]:min-h-0 group-data-[collapsible=icon]:w-auto group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0 md:min-h-0 md:gap-2 md:px-1 md:py-1">
                <span className="truncate whitespace-nowrap text-left text-sm font-medium text-sidebar-foreground transition-opacity duration-200 group-data-[collapsible=icon]:w-0 group-data-[collapsible=icon]:overflow-hidden group-data-[collapsible=icon]:opacity-0 md:text-xs">
                  Demo Shop
                </span>
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary md:size-7">
                  <UserIcon className="size-4 md:size-3.5" aria-hidden="true" />
                </span>
              </div>
            ) : (
              <UserButton
                showName
                appearance={{
                  elements: {
                    rootBox: "flex! w-full! group-data-[collapsible=icon]:w-auto!",
                    userButtonTrigger:
                      "flex! min-h-11! w-full! justify-between! rounded-md px-1.5 py-1.5 hover:bg-sidebar-accent group-data-[collapsible=icon]:min-h-0! group-data-[collapsible=icon]:w-auto! group-data-[collapsible=icon]:justify-center! group-data-[collapsible=icon]:px-0! md:min-h-0! md:px-1 md:py-1",
                    userButtonBox:
                      "flex! w-full! items-center! justify-between! gap-2.5 group-data-[collapsible=icon]:w-auto! group-data-[collapsible=icon]:justify-center! md:gap-2",
                    userButtonAvatarBox: "order-last shrink-0 size-9! md:size-7!",
                    userButtonOuterIdentifier:
                      "order-first truncate! whitespace-nowrap! text-left text-sm! font-medium text-sidebar-foreground transition-opacity duration-200 group-data-[collapsible=icon]:w-0! group-data-[collapsible=icon]:overflow-hidden! group-data-[collapsible=icon]:opacity-0! md:text-xs!",
                  },
                }}
              />
            )}
            {/* === HACKATHON_TEST_MODE_END === */}
          </div>
          <div className="flex min-h-11 shrink-0 items-center gap-2 transition-opacity duration-200 group-data-[collapsible=icon]:pointer-events-none group-data-[collapsible=icon]:w-0 group-data-[collapsible=icon]:overflow-hidden group-data-[collapsible=icon]:opacity-0 md:h-8 md:min-h-0 md:gap-1.5">
            <Separator orientation="vertical" className="h-5 data-vertical:self-center md:h-4" />
            <ThemeToggle />
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
