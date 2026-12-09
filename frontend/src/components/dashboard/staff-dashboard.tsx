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
  getBorrowingStatistics,
  getRecentActivities,
  getStaffDashboardSummary,
} from "@/lib/dashboard-api";
import { useAuth } from "@/providers/auth-provider";
import type { BorrowRequestListItem } from "@/types/borrowing";
import type {
  BorrowingStatItem,
  RecentActivityItem,
  StaffDashboardSummary,
} from "@/types/dashboard";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

interface StaffDashboardData {
  summary: StaffDashboardSummary;
  approvedCount: number;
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

export function StaffDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState<StaffDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleRetry = useCallback(() => {
    setLoading(true);
    setError(null);
    setRefreshKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let active = true;

    const loadStaffDashboard = async () => {
      try {
        const [summary, stats, pendingRes, activitiesRes] = await Promise.all([
          getStaffDashboardSummary(),
          getBorrowingStatistics(),
          listAllBorrowRequests({ status: "PENDING", page: 1, limit: 5 }),
          getRecentActivities(1, 6),
        ]);

        if (!active) return;

        const approvedStat = stats.find(
          (s: BorrowingStatItem) => s.status === "APPROVED",
        );

        setData({
          summary,
          approvedCount: approvedStat?.count ?? 0,
          pendingItems: pendingRes.items,
          activities: activitiesRes.items,
        });
        setError(null);
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiClientError) {
          setError(err.message);
        } else {
          setError("Unable to load staff dashboard data. Please try again.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadStaffDashboard();
    return () => {
      active = false;
    };
  }, [refreshKey]);

  if (!user) {
    return null;
  }

  return (
    <PageContainer>
      <PageHeader
        title={`Staff Overview — ${user.name}`}
        description="Monitor pending borrowing requests, active issuances, overdue returns, and recent laboratory activity."
        actions={
          <Button
            render={<Link href="/dashboard/borrowings?status=PENDING" />}
            className="h-9 rounded-[var(--radius)] px-3.5 text-xs font-bold"
          >
            <AppIcon
              icon="withicons-suite:clipboard-check"
              size="sm"
              className="mr-1.5"
            />
            Review Pending Requests
          </Button>
        }
      />

      {loading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <LoadingState rows={1} />
            <LoadingState rows={1} />
            <LoadingState rows={1} />
            <LoadingState rows={1} />
          </div>
          <LoadingState rows={4} />
        </div>
      ) : error ? (
        <ErrorState
          title="Could not load staff dashboard"
          message={error}
          onRetry={handleRetry}
        />
      ) : data ? (
        <div className="space-y-6">
          <section
            aria-label="Operational summary"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            {[
              {
                label: "Pending Requests",
                value: data.summary.pendingRequests,
                helper: "Awaiting staff review",
                icon: "withicons-suite:clipboard-list",
                accentClass:
                  "bg-warning/15 text-warning-foreground dark:text-warning",
              },
              {
                label: "Approved Requests",
                value: data.approvedCount,
                helper: "Ready for issuing",
                icon: "withicons-suite:clipboard-check",
                accentClass: "bg-accent text-primary dark:text-brand-mint",
              },
              {
                label: "Issued Equipment",
                value: data.summary.activeIssued,
                helper: `${data.summary.availableEquipmentUnits} / ${data.summary.totalEquipmentUnits} units available`,
                icon: "withicons-suite:package",
                accentClass: "bg-accent text-primary dark:text-brand-mint",
              },
              {
                label: "Overdue Equipment",
                value: data.summary.overdueBorrowings,
                helper:
                  data.summary.overdueBorrowings > 0
                    ? "Requires follow-up"
                    : "All items on schedule",
                icon: "withicons-suite:alert-circle",
                accentClass:
                  data.summary.overdueBorrowings > 0
                    ? "bg-destructive/15 text-destructive"
                    : "bg-muted text-muted-foreground",
              },
            ].map((card) => (
              <Card key={card.label} className="min-w-0">
                <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                  <CardTitle className="truncate text-sm font-medium text-muted-foreground">
                    {card.label}
                  </CardTitle>
                  <span
                    className={`flex size-9 shrink-0 items-center justify-center rounded-[var(--radius)] ${card.accentClass}`}
                  >
                    <AppIcon icon={card.icon} size="lg" />
                  </span>
                </CardHeader>
                <CardContent className="space-y-1">
                  <p className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                    {card.value}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {card.helper}
                  </p>
                </CardContent>
              </Card>
            ))}
          </section>

          <section aria-label="Staff quick actions" className="space-y-3">
            <SectionHeader
              title="Quick Actions"
              description="Common staff operational shortcuts."
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "Pending Requests Queue",
                  description:
                    "Approve or reject incoming student borrowing requests.",
                  href: "/dashboard/borrowings?status=PENDING",
                  icon: "withicons-suite:clipboard-check",
                  primary: true,
                },
                {
                  title: "All Borrowing Requests",
                  description:
                    "Search and filter all laboratory borrowing records.",
                  href: "/dashboard/borrowings",
                  icon: "withicons-suite:clipboard-list",
                  primary: false,
                },
                {
                  title: "Equipment Catalog",
                  description:
                    "Inspect laboratory inventory availability and item details.",
                  href: "/dashboard/equipment",
                  icon: "withicons-suite:test-tube",
                  primary: false,
                },
              ].map((action) => (
                <Card key={action.title} className="min-w-0">
                  <CardContent className="flex h-full flex-col justify-between gap-4 pt-4">
                    <div className="flex items-start gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-[var(--radius)] bg-accent text-primary dark:text-brand-mint">
                        <AppIcon icon={action.icon} size="lg" />
                      </span>
                      <div className="min-w-0 space-y-1">
                        <h3 className="truncate text-sm font-bold text-foreground">
                          {action.title}
                        </h3>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          {action.description}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant={action.primary ? "default" : "outline"}
                      render={<Link href={action.href} />}
                      className="h-9 w-full justify-between rounded-[var(--radius)] px-3 text-xs font-bold"
                    >
                      <span>Open</span>
                      <AppIcon icon="withicons-suite:chevron-right" size="sm" />
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card className="min-w-0 lg:col-span-1">
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
                <div className="min-w-0 space-y-0.5">
                  <CardTitle className="flex items-center gap-2 text-base font-bold">
                    <AppIcon icon="withicons-suite:clipboard-list" size="md" />
                    Pending Shortcuts
                  </CardTitle>
                  <CardDescription>
                    Latest requests awaiting decision.
                  </CardDescription>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  render={<Link href="/dashboard/borrowings?status=PENDING" />}
                  className="shrink-0 rounded-[var(--radius)] px-2 text-xs font-bold text-primary dark:text-brand-mint"
                >
                  All
                </Button>
              </CardHeader>
              <CardContent>
                {data.pendingItems.length === 0 ? (
                  <EmptyState
                    title="No pending requests"
                    description="All borrowing requests have been reviewed."
                  />
                ) : (
                  <ul className="divide-y divide-border">
                    {data.pendingItems.map((req) => (
                      <li
                        key={req.id}
                        className="flex flex-col gap-1.5 py-3 first:pt-0 last:pb-0"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <Link
                            href={`/dashboard/borrowings/${req.id}`}
                            className="truncate text-sm font-bold text-foreground hover:text-primary hover:underline dark:hover:text-brand-mint"
                          >
                            {req.equipment.name}
                          </Link>
                          <StatusBadge status={req.status} />
                        </div>
                        <p className="truncate text-xs text-muted-foreground">
                          {req.user?.name || "Student"} · Qty {req.quantity} ·{" "}
                          {formatDate(req.requestedStart)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <div className="min-w-0 lg:col-span-2">
              <StudentRecentActivities activities={data.activities} />
            </div>
          </div>
        </div>
      ) : null}
    </PageContainer>
  );
}
