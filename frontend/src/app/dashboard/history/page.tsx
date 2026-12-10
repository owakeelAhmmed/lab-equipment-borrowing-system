"use client";

import { PageContainer, PageHeader } from "@/components/shared/page-shell";
import { PaginationControls } from "@/components/shared/pagination-controls";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/shared/state-feedback";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getRecentActivities } from "@/lib/dashboard-api";
import { useAuth } from "@/providers/auth-provider";
import type { PaginationMeta, RecentActivityItem } from "@/types/dashboard";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

function formatActivityDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export default function BorrowingHistoryPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<RecentActivityItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isStaffOrAdmin = user?.role === "STAFF" || user?.role === "ADMIN";

  const loadHistory = useCallback(async (page: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await getRecentActivities(page, 10);
      setItems(res.items);
      setPagination(res.pagination);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load borrowing history.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getRecentActivities(1, 10)
      .then((res) => {
        if (!active) return;
        setItems(res.items);
        setPagination(res.pagination);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load borrowing history.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <PageContainer>
      <PageHeader
        title="Borrowing History"
        description={
          isStaffOrAdmin
            ? "Audit trail of borrowing requests, approvals, issuances, and returns."
            : "Timeline of your borrowing requests, approvals, issuances, and returns."
        }
      />

      {loading ? <LoadingState rows={5} /> : null}

      {!loading && error ? (
        <ErrorState
          message={error}
          onRetry={() => void loadHistory(pagination.page)}
        />
      ) : null}

      {!loading && !error && items.length === 0 ? (
        <EmptyState
          title="No borrowing history yet"
          description="Activity will appear here once borrowing requests are submitted or processed."
        />
      ) : null}

      {!loading && !error && items.length > 0 ? (
        <Card>
          <CardContent className="divide-y divide-border p-0">
            {items.map((item) => {
              const detailHref = isStaffOrAdmin
                ? `/dashboard/requests/${item.borrowRequestId}`
                : `/dashboard/borrowings/${item.borrowRequestId}`;

              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-bold text-foreground">
                        {item.borrowRequest.equipment.name}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        ({item.borrowRequest.equipment.code})
                      </span>
                      <StatusBadge status={item.borrowRequest.status} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Qty: {item.borrowRequest.quantity}
                      {item.actor ? ` · By ${item.actor.name} (${item.actor.role})` : ""}
                      {" · "}
                      {formatActivityDate(item.createdAt)}
                    </p>
                    {item.note ? (
                      <p className="text-xs text-muted-foreground">{item.note}</p>
                    ) : null}
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    className="w-fit shrink-0 rounded-[var(--radius)]"
                    render={<Link href={detailHref} />}
                  >
                    View Details
                  </Button>
                </div>
              );
            })}
          </CardContent>
          <div className="px-4 pb-4">
            <PaginationControls
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              onPageChange={(nextPage) => void loadHistory(nextPage)}
            />
          </div>
        </Card>
      ) : null}
    </PageContainer>
  );
}
