"use client";

import { AppIcon } from "@/components/shared/app-icon";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import {
  getNavigationForRole,
  type NavItem,
  type UserRole,
} from "@/config/navigation.config";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/providers/auth-provider";
import { useState, type ReactNode } from "react";

interface DashboardLayoutProps {
  role: UserRole;
  userName?: string;
  userEmail?: string;
  breadcrumb?: string;
  onSignOut?: () => void;
  children: ReactNode;
}

function SidebarNav({
  items,
  pathname,
  onNavigate,
}: {
  items: NavItem[];
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Sidebar Navigation" className="flex-1 space-y-1 px-3 py-4">
      {items.map((item) => {
        const isActive =
          pathname === item.href ||
          (item.href !== "/dashboard" && pathname.startsWith(item.href));

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-[var(--radius)] px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
              isActive
                ? "bg-sidebar-primary text-sidebar-primary-foreground"
                : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
            )}
          >
            <AppIcon icon={item.icon} size="nav" />
            <span className="truncate">{item.title}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function DashboardLayout({
  role,
  userName = "User",
  userEmail = "",
  breadcrumb = "Dashboard",
  onSignOut,
  children,
}: DashboardLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navItems = getNavigationForRole(role);
  const initials = userName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside className="hidden h-dvh w-64 shrink-0 flex-col overflow-y-auto border-r border-sidebar-border bg-sidebar lg:flex">
        <div className="flex h-[var(--header-height)] items-center gap-2.5 border-b border-sidebar-border px-5">
          <AppIcon
            icon="withicons-suite:test-tube"
            size="lg"
            className="text-sidebar-primary"
          />
          <span className="truncate text-base font-bold tracking-tight text-sidebar-foreground">
            LabTrack
          </span>
        </div>
        <SidebarNav items={navItems} pathname={pathname} />
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-[var(--header-height)] items-center justify-between gap-4 border-b border-border bg-card/95 px-4 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            {/* Mobile Drawer Trigger */}
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-9 rounded-[var(--radius)] lg:hidden"
                    aria-label="Open navigation menu"
                  />
                }
              >
                <AppIcon icon="withicons-suite:menu" size="md" />
              </SheetTrigger>
              <SheetContent side="left" className="w-64 bg-sidebar p-0">
                <div className="flex h-[var(--header-height)] items-center gap-2.5 border-b border-sidebar-border px-5">
                  <AppIcon
                    icon="withicons-suite:test-tube"
                    size="lg"
                    className="text-sidebar-primary"
                  />
                  <span className="text-base font-bold text-sidebar-foreground">
                    LabTrack
                  </span>
                </div>
                <SidebarNav
                  items={navItems}
                  pathname={pathname}
                  onNavigate={() => setMobileOpen(false)}
                />
              </SheetContent>
            </Sheet>

            <span className="truncate text-sm font-medium text-muted-foreground">
              {breadcrumb}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <ThemeToggle />

            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="outline"
                    className="h-9 gap-2 rounded-[var(--radius)] px-2.5"
                    aria-label="User menu"
                  />
                }
              >
                <Avatar className="size-6">
                  {user?.image ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={user.image}
                      alt={user.name || "User"}
                      className="size-full rounded-full object-cover"
                    />
                  ) : (
                    <AvatarFallback className="bg-accent text-xs font-bold text-accent-foreground">
                      {initials || "U"}
                    </AvatarFallback>
                  )}
                </Avatar>
                <span className="hidden max-w-[120px] truncate text-sm sm:inline">
                  {userName}
                </span>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-56 rounded-[var(--radius)]"
              >
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-0.5">
                      <p className="truncate text-sm font-bold">{userName}</p>
                      {userEmail ? (
                        <p className="truncate text-xs text-muted-foreground">
                          {userEmail}
                        </p>
                      ) : null}
                      <p className="text-[11px] font-medium text-muted-foreground">
                        Role: {role}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => router.push("/dashboard/profile")}>
                  <AppIcon icon="withicons-suite:user" size="sm" className="mr-2" />
                  Profile
                </DropdownMenuItem>
                {onSignOut ? (
                  <DropdownMenuItem onClick={onSignOut}>
                    <AppIcon
                      icon="withicons-suite:log-out"
                      size="sm"
                      className="mr-2"
                    />
                    Sign out
                  </DropdownMenuItem>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
