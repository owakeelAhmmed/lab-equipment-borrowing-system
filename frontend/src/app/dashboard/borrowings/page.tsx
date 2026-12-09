"use client";

import { ProtectedRoute } from "@/components/auth/protected-route";
import {
  ReviewRequestDialog,
  type ReviewAction,
} from "@/components/borrowing/review-request-dialog";
import { AppIcon } from "@/components/shared/app-icon";
import { AppSelect, type SelectOption } from "@/components/shared/app-select";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiClientError } from "@/lib/api-client";
import { listAllBorrowRequests } from "@/lib/borrowing-api";
import { useAuth } from "@/providers/auth-provider";
import type { BorrowRequestListItem } from "@/types/borrowing";
import type { BorrowRequestStatus, PaginationMeta } from "@/types/dashboard";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";

const PAGE_LIMIT = 10;

const VALID_STATUSES: BorrowRequestStatus[] = [
  "PENDING",
  "APPROVED",
  "REJECTED",
  "ISSUED",
  "RETURNED",
  "OVERDUE",
  "CANCELLED",
];

const STATUS_OPTIONS: SelectOption[] = [
  { value: "ALL", label: "All statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "ISSUED", label: "Issued" },
  { value: "OVERDUE", label: "Overdue" },
  { value: "RETURNED", label: "Returned" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CANCELLED", label: "Cancelled" },
];

function formatDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function StaffBorrowingsContent() {
  const { user } = useAuth();
  const searchParams = useSearchParams();

  const rawInitialStatus = searchParams.get("status")?.toUpperCase() ?? "";
  const initialStatus = VALID_STATUSES.includes(
    rawInitialStatus as BorrowRequestStatus,
  )
    ? rawInitialStatus
    : "";

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<BorrowRequestListItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [reviewTarget, setReviewTarget] = useState<{
    request: BorrowRequestListItem;
    action: ReviewAction;
  } | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;

    const loadRequests = async () => {
      try {
        const result = await listAllBorrowRequests({
          status: (statusFilter as BorrowRequestStatus) || undefined,
          search: debouncedSearch || undefined,
          page,
          limit: PAGE_LIMIT,
        });

        if (!active) return;
        setItems(result.items);
        setPagination(result.pagination);
        setError(null);
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiClientError) {
          setError(err.message);
        } else {
          setError("Unable to load borrowing requests. Please try again.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadRequests();
    return () => {
      active = false;
    };
  }, [statusFilter, debouncedSearch, page, refreshKey]);

  const triggerReload = useCallback(() => {
    setLoading(true);
    setError(null);
    setRefreshKey((prev) => prev + 1);
  }, []);

  const hasActiveFilters = Boolean(searchInput.trim() || statusFilter);

  const handleResetFilters = useCallback(() => {
    setSearchInput("");
    setDebouncedSearch("");
    setStatusFilter("");
    setPage(1);
    setLoading(true);
  }, []);

  return (
    <PageContainer>
      <PageHeader
        title="Borrowing Request Management"
        description="Review student borrowing requests, inspect details, and approve or reject pending requests."
      />

      <section
        aria-label="Filter borrowing requests"
        className="rounded-[var(--radius-lg)] border border-border bg-card p-4"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="relative sm:col-span-2">
            <Label htmlFor="staff-borrowings-search" className="sr-only">
              Search requests by equipment or purpose
            </Label>
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
              <AppIcon icon="withicons-suite:search" size="sm" />
            </span>
            <Input
              id="staff-borrowings-search"
              type="search"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setLoading(true);
              }}
              placeholder="Search by equipment name, code, or purpose..."
              className="h-10 rounded-[var(--radius)] pl-9"
            />
          </div>

          <div>
            <Label htmlFor="staff-borrowings-status" className="sr-only">
              Filter by status
            </Label>
            <AppSelect
              id="staff-borrowings-status"
              value={statusFilter || "ALL"}
              onValueChange={(val) => {
                setStatusFilter(val === "ALL" ? "" : val);
                setPage(1);
                setLoading(true);
              }}
              options={STATUS_OPTIONS}
              placeholder="All statuses"
            />
          </div>
        </div>

        {hasActiveFilters ? (
          <div className="mt-3 flex justify-end border-t border-border pt-2.5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleResetFilters}
              className="h-8 rounded-[var(--radius)] px-2.5 text-xs text-muted-foreground hover:text-foreground"
            >
              <AppIcon icon="withicons-suite:close" size="sm" className="mr-1" />
              Reset filters
            </Button>
          </div>
        ) : null}
      </section>

      {loading ? (
        <LoadingState rows={4} />
      ) : error ? (
        <ErrorState
          title="Could not load borrowing requests"
          message={error}
          onRetry={triggerReload}
        />
      ) : items.length === 0 ? (
        <EmptyState
          title={
            hasActiveFilters
              ? "No requests match your filters"
              : "No borrowing requests found"
          }
          description={
            hasActiveFilters
              ? "Try clearing your search or selecting another status."
              : "Incoming student borrowing requests will appear here."
          }
          action={
            hasActiveFilters ? (
              <Button
                type="button"
                variant="outline"
                onClick={handleResetFilters}
                className="h-9 rounded-[var(--radius)] px-4 text-xs font-bold"
              >
                Reset filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-4">
          <p className="text-xs text-muted-foreground">
            Showing {items.length} of {pagination.total} request
            {pagination.total === 1 ? "" : "s"}
          </p>

          <div className="space-y-3">
            {items.map((req) => {
              const canReview =
                req.status === "PENDING" && user?.id !== req.userId;

              return (
                <Card key={req.id} className="min-w-0">
                  <CardContent className="flex flex-col gap-4 pt-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/dashboard/borrowings/${req.id}`}
                          className="truncate text-sm font-bold text-foreground hover:text-primary hover:underline dark:hover:text-brand-mint"
                        >
                          {req.equipment.name}
                        </Link>
                        <span className="font-mono text-xs text-muted-foreground">
                          ({req.equipment.code})
                        </span>
                        <StatusBadge status={req.status} />
                      </div>

                      {req.user ? (
                        <p className="truncate text-xs text-muted-foreground">
                          Requested by{" "}
                          <strong className="text-foreground">
                            {req.user.name}
                          </strong>{" "}
                          ({req.user.email})
                        </p>
                      ) : null}

                      <p className="line-clamp-2 text-xs text-muted-foreground">
                        {req.purpose}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span>
                          Qty:{" "}
                          <strong className="text-foreground">
                            {req.quantity}
                          </strong>
                        </span>
                        <span>
                          Period:{" "}
                          <strong className="text-foreground">
                            {formatDate(req.requestedStart)} –{" "}
                            {formatDate(req.requestedEnd)}
                          </strong>
                        </span>
                        <span>
                          Submitted:{" "}
                          <strong className="text-foreground">
                            {formatDate(req.createdAt)}
                          </strong>
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {canReview ? (
                        <>
                          <Button
                            type="button"
                            size="sm"
                            onClick={() =>
                              setReviewTarget({
                                request: req,
                                action: "approve",
                              })
                            }
                            className="h-9 rounded-[var(--radius)] px-3 text-xs font-bold"
                          >
                            Approve
                          </Button>
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            onClick={() =>
                              setReviewTarget({
                                request: req,
                                action: "reject",
                              })
                            }
                            className="h-9 rounded-[var(--radius)] px-3 text-xs font-bold"
                          >
                            Reject
                          </Button>
                        </>
                      ) : null}
                      <Button
                        variant="outline"
                        size="sm"
                        render={<Link href={`/dashboard/borrowings/${req.id}`} />}
                        className="h-9 rounded-[var(--radius)] px-3 text-xs font-bold"
                      >
                        Details
                        <AppIcon
                          icon="withicons-suite:chevron-right"
                          size="sm"
                          className="ml-1"
                        />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <PaginationControls
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            onPageChange={(nextPage) => {
              setPage(nextPage);
              setLoading(true);
            }}
          />
        </div>
      )}

      <ReviewRequestDialog
        requestId={reviewTarget?.request.id ?? null}
        action={reviewTarget?.action ?? null}
        equipmentName={reviewTarget?.request.equipment.name}
        requesterName={reviewTarget?.request.user?.name}
        open={Boolean(reviewTarget)}
        onOpenChange={(open) => {
          if (!open) setReviewTarget(null);
        }}
        onCompleted={triggerReload}
      />
    </PageContainer>
  );
}

export default function StaffBorrowingsPage() {
  return (
    <ProtectedRoute allowedRoles={["STAFF", "ADMIN"]}>
      <Suspense fallback={<LoadingState rows={4} />}>
        <StaffBorrowingsContent />
      </Suspense>
    </ProtectedRoute>
  );
}
