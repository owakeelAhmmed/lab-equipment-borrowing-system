"use client";

import { ProtectedRoute } from "@/components/auth/protected-route";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { AuthProvider, useAuth } from "@/providers/auth-provider";
import type { AuthenticatedUser } from "@/types";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";

function getBreadcrumb(pathname: string): string {
  if (pathname === "/dashboard") return "Dashboard";
  const segment = pathname.replace(/^\/dashboard\//, "").split("/")[0] || "";
  if (!segment) return "Dashboard";
  return segment.charAt(0).toUpperCase() + segment.slice(1);
}

function DashboardShell({ children }: { children: ReactNode }) {
  const { user, signOut } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  if (!user) {
    return null;
  }

  return (
    <DashboardLayout
      role={user.role}
      userName={user.name}
      userEmail={user.email}
      breadcrumb={getBreadcrumb(pathname)}
      onSignOut={async () => {
        await signOut();
        router.replace("/login");
      }}
    >
      {children}
    </DashboardLayout>
  );
}

export function DashboardClientShell({
  initialUser,
  children,
}: {
  initialUser: AuthenticatedUser | null;
  children: ReactNode;
}) {
  return (
    <AuthProvider initialUser={initialUser}>
      <ProtectedRoute>
        <DashboardShell>{children}</DashboardShell>
      </ProtectedRoute>
    </AuthProvider>
  );
}
