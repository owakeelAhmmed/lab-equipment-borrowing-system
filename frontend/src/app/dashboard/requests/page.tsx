"use client";

import { BorrowRequestForm } from "@/components/borrowing/borrow-request-form";
import { CancelRequestDialog } from "@/components/borrowing/cancel-request-dialog";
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
import { listMyBorrowRequests } from "@/lib/borrowing-api";
import type { BorrowRequestListItem } from "@/types/borrowing";
import type { BorrowRequestStatus, PaginationMeta } from "@/types/dashboard";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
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
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function canCancelStatus(status: BorrowRequestStatus): boolean {
  return status === "PENDING" || status === "APPROVED";
}

function MyRequestsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialEquipmentId = searchParams.get("equipmentId") ?? "";
  const rawInitialStatus = searchParams.get("status")?.toUpperCase() ?? "";
  const initialStatus = VALID_STATUSES.includes(
    rawInitialStatus as BorrowRequestStatus,
  )
    ? rawInitialStatus
    : "";

  const [showNewForm, setShowNewForm] = useState(Boolean(initialEquipmentId));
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

  const [cancelTarget, setCancelTarget] =
    useState<BorrowRequestListItem | null>(null);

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
        const result = await listMyBorrowRequests({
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
          setError("Unable to load your borrowing requests. Please try again.");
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
        title="My Borrowing Requests"
        description="Submit new equipment requests, track approval status, and manage active requests."
        actions={
          <Button
            type="button"
            variant={showNewForm ? "outline" : "default"}
            onClick={() => setShowNewForm((prev) => !prev)}
            className="h-9 rounded-[var(--radius)] px-3.5 text-xs font-bold"
          >
            <AppIcon
              icon={
                showNewForm
                  ? "withicons-suite:close"
                  : "withicons-suite:clipboard-list"
              }
              size="sm"
              className="mr-1.5"
            />
            {showNewForm ? "Close Form" : "New Request"}
          </Button>
        }
      />

      {showNewForm ? (
        <BorrowRequestForm
          initialEquipmentId={initialEquipmentId}
          onCancel={() => {
            setShowNewForm(false);
            if (initialEquipmentId) {
              router.replace("/dashboard/requests");
            }
          }}
        />
      ) : null}

      <section
        aria-label="Filter borrowing requests"
        className="rounded-[var(--radius-lg)] border border-border bg-card p-4"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="relative sm:col-span-2">
            <Label htmlFor="requests-search" className="sr-only">
              Search requests by equipment or purpose
            </Label>
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
              <AppIcon icon="withicons-suite:search" size="sm" />
            </span>
            <Input
              id="requests-search"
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
            <Label htmlFor="requests-status" className="sr-only">
              Filter by status
            </Label>
            <AppSelect
              id="requests-status"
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
              : "No borrowing requests yet"
          }
          description={
            hasActiveFilters
              ? "Try clearing your search or selecting a different status."
              : "Browse the equipment catalog or start a new request to borrow laboratory equipment."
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
            ) : (
              <Button
                render={<Link href="/dashboard/equipment" />}
                className="h-9 rounded-[var(--radius)] px-4 text-xs font-bold"
              >
                Browse Equipment
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          <p className="text-xs text-muted-foreground">
            Showing {items.length} of {pagination.total} request
            {pagination.total === 1 ? "" : "s"}
          </p>

          <div className="space-y-3">
            {items.map((req) => (
              <Card key={req.id} className="min-w-0">
                <CardContent className="flex flex-col gap-4 pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/dashboard/requests/${req.id}`}
                        className="truncate text-sm font-bold text-foreground hover:text-primary hover:underline dark:hover:text-brand-mint"
                      >
                        {req.equipment.name}
                      </Link>
                      <span className="font-mono text-xs text-muted-foreground">
                        ({req.equipment.code})
                      </span>
                      <StatusBadge status={req.status} />
                    </div>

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
                        Requested:{" "}
                        <strong className="text-foreground">
                          {formatDate(req.requestedStart)}
                        </strong>
                      </span>
                      <span>
                        Expected return:{" "}
                        <strong className="text-foreground">
                          {formatDate(req.requestedEnd)}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      render={<Link href={`/dashboard/requests/${req.id}`} />}
                      className="h-9 rounded-[var(--radius)] px-3 text-xs font-bold"
                    >
                      View Details
                      <AppIcon
                        icon="withicons-suite:chevron-right"
                        size="sm"
                        className="ml-1"
                      />
                    </Button>
                    {canCancelStatus(req.status) ? (
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={() => setCancelTarget(req)}
                        className="h-9 rounded-[var(--radius)] px-3 text-xs font-bold"
                      >
                        Cancel
                      </Button>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            ))}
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

      <CancelRequestDialog
        requestId={cancelTarget?.id ?? null}
        equipmentName={cancelTarget?.equipment.name}
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => {
          if (!open) setCancelTarget(null);
        }}
        onCancelled={triggerReload}
      />
    </PageContainer>
  );
}

export default function MyBorrowingRequestsPage() {
  return (
    <Suspense fallback={<LoadingState rows={4} />}>
      <MyRequestsContent />
    </Suspense>
  );
}
