"use client";

import { AdminDashboard } from "@/components/dashboard/admin-dashboard";
import { StaffDashboard } from "@/components/dashboard/staff-dashboard";
import { StudentDashboard } from "@/components/dashboard/student-dashboard";
import { AppIcon } from "@/components/shared/app-icon";
import { PageContainer, PageHeader } from "@/components/shared/page-shell";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useAuth } from "@/providers/auth-provider";
import type { UserRole } from "@/types";

const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  STUDENT:
    "Browse available laboratory equipment, submit borrowing requests, and track your borrowing history.",
  STAFF:
    "Manage laboratory equipment inventory, review borrow requests, issue items, and record returns.",
  ADMIN:
    "Full access to laboratory operations, inventory, borrowing workflows, and user role management.",
};

export default function DashboardEntryPage() {
  const { user } = useAuth();

  if (!user) {
    return null;
  }

  if (user.role === "STUDENT") {
    return <StudentDashboard />;
  }

  if (user.role === "ADMIN") {
    return <AdminDashboard />;
  }

  if (user.role === "STAFF") {
    return <StaffDashboard />;
  }

  return (
    <PageContainer>
      <PageHeader
        title={`Welcome, ${user.name}`}
        description={ROLE_DESCRIPTIONS[user.role]}
        actions={
          <div className="flex items-center gap-2">
            <Badge className="px-2.5 py-0.5 text-xs font-bold">
              {user.role}
            </Badge>
            <StatusBadge status={user.isActive ? "AVAILABLE" : "RETIRED"} />
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <AppIcon icon="withicons-suite:user" size="md" />
              Account Profile
            </CardTitle>
            <CardDescription>Verified session from /api/users/me</CardDescription>
          </CardHeader>
          <CardContent className="space-y-1.5 text-sm">
            <p className="truncate">
              <span className="text-muted-foreground">Name:</span>{" "}
              <span className="font-medium">{user.name}</span>
            </p>
            <p className="truncate">
              <span className="text-muted-foreground">Email:</span>{" "}
              <span className="font-medium">{user.email}</span>
            </p>
            <p>
              <span className="text-muted-foreground">Role:</span>{" "}
              <span className="font-medium">{user.role}</span>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <AppIcon icon="withicons-suite:shield-check" size="md" />
              Session Security
            </CardTitle>
            <CardDescription>Cookie-based Better Auth session</CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Your session is authenticated via HTTP-only cookies and authorized
            against the backend API.
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  );
}
