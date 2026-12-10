"use client";

import { StudentRecentActivities } from "@/components/dashboard/student-recent-activities";
import { AppIcon } from "@/components/shared/app-icon";
import {
  PageContainer,
  PageHeader,
  SectionHeader,
} from "@/components/shared/page-shell";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/shared/state-feedback";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ApiClientError } from "@/lib/api-client";
import { listAllBorrowRequests } from "@/lib/borrowing-api";
import {
  getRecentActivities,
  getStaffDashboardSummary,
} from "@/lib/dashboard-api";
import { useAuth } from "@/providers/auth-provider";
import type { BorrowRequestListItem } from "@/types/borrowing";
import type {
  RecentActivityItem,
  StaffDashboardSummary,
} from "@/types/dashboard";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

interface AdminDashboardData {
  summary: StaffDashboardSummary;
  pendingItems: BorrowRequestListItem[];
  activities: RecentActivityItem[];
}

function formatDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function AdminDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleRetry = useCallback(() => {
    setLoading(true);
    setError(null);
    setRefreshKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const [summary, pendingRes, activitiesRes] = await Promise.all([
          getStaffDashboardSummary(),
          listAllBorrowRequests({ status: "PENDING", page: 1, limit: 5 }),
          getRecentActivities(1, 6),
        ]);

        if (!active) return;

        setData({
          summary,
          pendingItems: pendingRes.items,
          activities: activitiesRes.items,
        });
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof ApiClientError
            ? err.message
            : "Unable to load admin dashboard.",
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [refreshKey]);

  const kpis = data
    ? [
        {
          label: "Total Equipment",
          value: data.summary.totalEquipmentUnits,
          icon: "withicons-suite:test-tube",
        },
        {
          label: "Available Equipment",
          value: data.summary.availableEquipmentUnits,
          icon: "withicons-suite:check-circle",
        },
        {
          label: "Currently Issued",
          value: data.summary.activeIssued,
          icon: "withicons-suite:package",
        },
        {
          label: "Pending Requests",
          value: data.summary.pendingRequests,
          icon: "withicons-suite:clipboard-check",
        },
        {
          label: "Overdue Items",
          value: data.summary.overdueBorrowings,
          icon: "withicons-suite:alert-triangle",
        },
        {
          label: "Registered Users",
          value: data.summary.totalRegisteredUsers,
          icon: "withicons-suite:users-round",
        },
      ]
    : [];

  return (
    <PageContainer>
      <PageHeader
        title="Admin Dashboard"
        description={`Welcome back, ${user?.name ?? "Administrator"}. Full system overview of laboratory inventory, borrowing workflows, and user accounts.`}
        actions={
          <Badge className="px-2.5 py-1 text-xs font-bold">ADMIN</Badge>
        }
      />

      {loading ? (
        <LoadingState rows={4} />
      ) : error ? (
        <ErrorState
          title="Unable to load admin dashboard"
          message={error}
          onRetry={handleRetry}
        />
      ) : data ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {kpis.map((kpi) => (
              <Card key={kpi.label}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    {kpi.label}
                  </CardTitle>
                  <AppIcon
                    icon={kpi.icon}
                    size="md"
                    className="text-primary"
                  />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{kpi.value}</div>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base font-bold">
                Quick Actions
              </CardTitle>
              <CardDescription>
                Administrative shortcuts for equipment, users, and borrowing
                management.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Button
                render={<Link href="/dashboard/equipment/new" />}
                className="rounded-[var(--radius)]"
              >
                Add Equipment
              </Button>
              <Button
                variant="outline"
                render={<Link href="/dashboard/users" />}
                className="rounded-[var(--radius)]"
              >
                Manage Users
              </Button>
              <Button
                variant="outline"
                render={<Link href="/dashboard/borrowings" />}
                className="rounded-[var(--radius)]"
              >
                Borrow Requests
              </Button>
              <Button
                variant="outline"
                render={<Link href="/dashboard/returns" />}
                className="rounded-[var(--radius)]"
              >
                Returns &amp; Overdue
              </Button>
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-base font-bold">
                    Pending Borrow Requests
                  </CardTitle>
                  <CardDescription>
                    Latest student requests awaiting review.
                  </CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  render={<Link href="/dashboard/borrowings" />}
                  className="rounded-[var(--radius)]"
                >
                  View All
                </Button>
              </CardHeader>
              <CardContent>
                {data.pendingItems.length === 0 ? (
                  <EmptyState
                    title="No pending requests"
                    description="All borrowing requests have been reviewed."
                  />
                ) : (
                  <div className="space-y-3">
                    {data.pendingItems.map((req) => (
                      <div
                        key={req.id}
                        className="flex items-center justify-between gap-3 rounded-[var(--radius)] border border-border p-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-foreground">
                            {req.equipment.name}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {req.user?.name ?? "Student"} · Qty {req.quantity} ·{" "}
                            {formatDate(req.requestedStart)}
                          </p>
                        </div>
                        <StatusBadge status={req.status} />
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="space-y-4">
              <SectionHeader title="System Activity" />
              <StudentRecentActivities activities={data.activities} />
            </div>
          </div>
        </div>
      ) : null}
    </PageContainer>
  );
}
