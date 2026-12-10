import { DashboardClientShell } from "@/components/layout/dashboard-client-shell";
import type { ReactNode } from "react";

export default function ProtectedDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <DashboardClientShell initialUser={null}>
      {children}
    </DashboardClientShell>
  );
}
