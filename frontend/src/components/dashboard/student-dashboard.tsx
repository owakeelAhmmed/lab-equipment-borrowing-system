"use client";

import { StudentBorrowingOverview } from "@/components/dashboard/student-borrowing-overview";
import { StudentQuickActions } from "@/components/dashboard/student-quick-actions";
import { StudentRecentActivities } from "@/components/dashboard/student-recent-activities";
import { StudentSummaryCards } from "@/components/dashboard/student-summary-cards";
import { AppIcon } from "@/components/shared/app-icon";
import { PageContainer, PageHeader } from "@/components/shared/page-shell";
import { ErrorState, LoadingState } from "@/components/shared/state-feedback";
import { Button } from "@/components/ui/button";
import { ApiClientError } from "@/lib/api-client";
import {
  getBorrowingStatistics,
  getRecentActivities,
  getStudentDashboardSummary,
} from "@/lib/dashboard-api";
import { useAuth } from "@/providers/auth-provider";
import type {
  BorrowingStatItem,
  RecentActivityItem,
  StudentDashboardSummary,
} from "@/types/dashboard";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

interface StudentDashboardData {
  summary: StudentDashboardSummary;
  activities: RecentActivityItem[];
  statistics: BorrowingStatItem[];
}

export function StudentDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState<StudentDashboardData | null>(null);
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

    const fetchDashboard = async () => {
      try {
        const [summary, activitiesRes, statistics] = await Promise.all([
          getStudentDashboardSummary(),
          getRecentActivities(1, 6),
          getBorrowingStatistics(),
        ]);

        if (!active) return;
        setData({
          summary,
          activities: activitiesRes.items,
          statistics,
        });
        setError(null);
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiClientError) {
          setError(err.message);
        } else {
          setError(
            "Unable to load your dashboard right now. Please try again.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void fetchDashboard();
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
        title={`Welcome back, ${user.name}`}
        description="Track your laboratory equipment requests, active borrowings, and recent updates."
        actions={
          <Button
            render={<Link href="/dashboard/equipment" />}
            className="h-9 rounded-[var(--radius)] px-3.5 text-xs font-bold"
          >
            <AppIcon icon="withicons-suite:test-tube" size="sm" className="mr-1.5" />
            Browse Equipment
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
          title="Could not load dashboard data"
          message={error}
          onRetry={handleRetry}
        />
      ) : data ? (
        <div className="space-y-6">
          <StudentSummaryCards summary={data.summary} />

          <StudentQuickActions />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="min-w-0 lg:col-span-2">
              <StudentRecentActivities activities={data.activities} />
            </div>
            <div className="min-w-0 lg:col-span-1">
              <StudentBorrowingOverview statistics={data.statistics} />
            </div>
          </div>
        </div>
      ) : null}
    </PageContainer>
  );
}
