import { DashboardClientShell } from "@/components/layout/dashboard-client-shell";
import { publicEnv } from "@/lib/env";
import type { ApiResponse, AuthenticatedUser } from "@/types";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

export default async function ProtectedDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  if (!cookieHeader) {
    redirect("/login");
  }

  let initialUser: AuthenticatedUser | null = null;

  try {
    const res = await fetch(`${publicEnv.apiBaseUrl}/api/users/me`, {
      headers: { cookie: cookieHeader },
      cache: "no-store",
    });

    if (res.status === 401) {
      redirect("/login");
    }

    if (res.ok) {
      const json = (await res.json()) as ApiResponse<AuthenticatedUser>;
      if (json.success) {
        initialUser = json.data;
      }
    }
  } catch {
    // Temporary network error: fall back to client-side ProtectedRoute retry/error handling
  }

  return (
    <DashboardClientShell initialUser={initialUser}>
      {children}
    </DashboardClientShell>
  );
}
