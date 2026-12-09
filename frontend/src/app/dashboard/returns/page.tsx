"use client";

import { ProtectedRoute } from "@/components/auth/protected-route";
import { ReturnEquipmentDialog } from "@/components/returns/return-equipment-dialog";
import { AppIcon } from "@/components/shared/app-icon";
import { PageContainer, PageHeader } from "@/components/shared/page-shell";
import { PaginationControls } from "@/components/shared/pagination-controls";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/shared/state-feedback";
import { StatusBadge } from "@/components/shared/status-badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ApiClientError } from "@/lib/api-client";
import { listAllBorrowRequests } from "@/lib/borrowing-api";
import { listReturns, markOverdueRequests } from "@/lib/issuing-returns-api";
import type { BorrowRequestListItem } from "@/types/borrowing";
import type { PaginationMeta } from "@/types/dashboard";
import type { ReturnRecordItem } from "@/types/issuing-returns";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

const PAGE_LIMIT = 10;

function formatDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function ReturnsContent() {
  const [issuedItems, setIssuedItems] = useState<BorrowRequestListItem[]>([]);
  const [overdueItems, setOverdueItems] = useState<BorrowRequestListItem[]>([]);

  const [returnPage, setReturnPage] = useState(1);
  const [returnRecords, setReturnRecords] = useState<ReturnRecordItem[]>([]);
  const [returnPagination, setReturnPagination] = useState<PaginationMeta>({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [returnTarget, setReturnTarget] =
    useState<BorrowRequestListItem | null>(null);
  const [markingOverdue, setMarkingOverdue] = useState(false);
  const [overdueNotice, setOverdueNotice] = useState<string | null>(null);

  const triggerReload = useCallback(() => {
    setLoading(true);
    setError(null);
    setRefreshKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let active = true;

    const loadData = async () => {
      try {
        const [issuedRes, overdueRes, returnsRes] = await Promise.all([
          listAllBorrowRequests({ status: "ISSUED", page: 1, limit: 50 }),
          listAllBorrowRequests({ status: "OVERDUE", page: 1, limit: 50 }),
          listReturns(returnPage, PAGE_LIMIT),
        ]);

        if (!active) return;
        setIssuedItems(issuedRes.items);
        setOverdueItems(overdueRes.items);
        setReturnRecords(returnsRes.items);
        setReturnPagination(returnsRes.pagination);
        setError(null);
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiClientError) {
          setError(err.message);
        } else {
          setError("Unable to load return records. Please try again.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadData();
    return () => {
      active = false;
    };
  }, [returnPage, refreshKey]);

  async function handleMarkOverdue() {
    if (markingOverdue) return;
    setMarkingOverdue(true);
    setOverdueNotice(null);
    try {
      const res = await markOverdueRequests();
      const count = res?.markedCount ?? 0;
      setOverdueNotice(
        count > 0
          ? `Marked ${count} past-due issuance${count === 1 ? "" : "s"} as overdue.`
          : "No additional past-due issuances found.",
      );
      triggerReload();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError("Unable to update overdue statuses.");
      }
    } finally {
      setMarkingOverdue(false);
    }
  }

  const activeReturnables = [...overdueItems, ...issuedItems];

  return (
    <PageContainer>
      <PageHeader
        title="Returns & Overdue"
        description="Process returned laboratory equipment, monitor overdue items, and review return records."
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={markingOverdue}
            onClick={() => {
              void handleMarkOverdue();
            }}
            className="h-9 rounded-[var(--radius)] px-3.5 text-xs font-bold"
          >
            <AppIcon
              icon="withicons-suite:alert-circle"
              size="sm"
              className="mr-1.5"
            />
            {markingOverdue ? "Checking overdue..." : "Refresh Overdue Status"}
          </Button>
        }
      />

      {overdueNotice ? (
        <Alert className="rounded-[var(--radius)]">
          <AppIcon icon="withicons-suite:check-circle" size="sm" />
          <AlertDescription>{overdueNotice}</AlertDescription>
        </Alert>
      ) : null}

      {loading ? (
        <LoadingState rows={4} />
      ) : error ? (
        <ErrorState
          title="Could not load returns data"
          message={error}
          onRetry={triggerReload}
        />
      ) : (
        <Tabs defaultValue="active" className="space-y-4">
          <TabsList className="w-full sm:w-fit">
            <TabsTrigger value="active">
              Active &amp; Overdue ({activeReturnables.length})
            </TabsTrigger>
            <TabsTrigger value="overdue">
              Overdue Only ({overdueItems.length})
            </TabsTrigger>
            <TabsTrigger value="records">
              Return Records ({returnPagination.total})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="active" className="space-y-3">
            {activeReturnables.length === 0 ? (
              <EmptyState
                title="No active issuances"
                description="Currently issued or overdue equipment awaiting return will appear here."
              />
            ) : (
              activeReturnables.map((req) => {
                const isOverdue = req.status === "OVERDUE";
                return (
                  <Card
                    key={req.id}
                    className={
                      isOverdue
                        ? "min-w-0 ring-warning/50 bg-warning/5"
                        : "min-w-0"
                    }
                  >
                    <CardContent className="flex flex-col gap-4 pt-4 lg:flex-row lg:items-center lg:justify-between">
                      <div className="min-w-0 space-y-1.5">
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
                            Student:{" "}
                            <strong className="text-foreground">
                              {req.user.name}
                            </strong>{" "}
                            ({req.user.email})
                          </p>
                        ) : null}
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          <span>
                            Qty:{" "}
                            <strong className="text-foreground">
                              {req.quantity}
                            </strong>
                          </span>
                          {req.issuance ? (
                            <>
                              <span>
                                Issued:{" "}
                                <strong className="text-foreground">
                                  {formatDate(req.issuance.issuedAt)}
                                </strong>
                              </span>
                              <span>
                                Due:{" "}
                                <strong
                                  className={
                                    isOverdue
                                      ? "text-destructive"
                                      : "text-foreground"
                                  }
                                >
                                  {formatDate(req.issuance.dueAt)}
                                </strong>
                              </span>
                            </>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => setReturnTarget(req)}
                          className="h-9 rounded-[var(--radius)] px-3.5 text-xs font-bold"
                        >
                          <AppIcon
                            icon="withicons-suite:rotate-ccw"
                            size="sm"
                            className="mr-1.5"
                          />
                          Process Return
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          render={
                            <Link href={`/dashboard/borrowings/${req.id}`} />
                          }
                          className="h-9 rounded-[var(--radius)] px-3 text-xs font-bold"
                        >
                          Details
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </TabsContent>

          <TabsContent value="overdue" className="space-y-3">
            {overdueItems.length === 0 ? (
              <EmptyState
                title="No overdue equipment"
                description="All currently issued laboratory equipment is within its due date."
              />
            ) : (
              overdueItems.map((req) => (
                <Card
                  key={req.id}
                  className="min-w-0 ring-warning/50 bg-warning/5"
                >
                  <CardContent className="flex flex-col gap-4 pt-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0 space-y-1.5">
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
                          Student:{" "}
                          <strong className="text-foreground">
                            {req.user.name}
                          </strong>{" "}
                          ({req.user.email})
                        </p>
                      ) : null}
                      {req.issuance ? (
                        <p className="text-xs text-destructive">
                          Due date: <strong>{formatDate(req.issuance.dueAt)}</strong>
                        </p>
                      ) : null}
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => setReturnTarget(req)}
                        className="h-9 rounded-[var(--radius)] px-3.5 text-xs font-bold"
                      >
                        Process Return
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        render={<Link href={`/dashboard/borrowings/${req.id}`} />}
                        className="h-9 rounded-[var(--radius)] px-3 text-xs font-bold"
                      >
                        Details
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="records" className="space-y-4">
            {returnRecords.length === 0 ? (
              <EmptyState
                title="No return records yet"
                description="Completed equipment returns will appear here."
              />
            ) : (
              <div className="space-y-3">
                {returnRecords.map((rec) => (
                  <Card key={rec.id} className="min-w-0">
                    <CardContent className="flex flex-col gap-4 pt-4 lg:flex-row lg:items-center lg:justify-between">
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/dashboard/borrowings/${rec.borrowRequestId}`}
                            className="truncate text-sm font-bold text-foreground hover:text-primary hover:underline dark:hover:text-brand-mint"
                          >
                            {rec.borrowRequest.equipment.name}
                          </Link>
                          <span className="font-mono text-xs text-muted-foreground">
                            ({rec.borrowRequest.equipment.code})
                          </span>
                          <StatusBadge status={rec.conditionIn} />
                        </div>

                        <p className="truncate text-xs text-muted-foreground">
                          Student:{" "}
                          <strong className="text-foreground">
                            {rec.borrowRequest.user.name}
                          </strong>{" "}
                          · Received by {rec.receivedBy.name}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          <span>
                            Qty:{" "}
                            <strong className="text-foreground">
                              {rec.borrowRequest.quantity}
                            </strong>
                          </span>
                          <span>
                            Returned:{" "}
                            <strong className="text-foreground">
                              {formatDate(rec.returnedAt)}
                            </strong>
                          </span>
                          {rec.notes ? (
                            <span className="truncate">Note: {rec.notes}</span>
                          ) : null}
                        </div>
                      </div>

                      <Button
                        variant="outline"
                        size="sm"
                        render={
                          <Link
                            href={`/dashboard/borrowings/${rec.borrowRequestId}`}
                          />
                        }
                        className="h-9 w-fit shrink-0 rounded-[var(--radius)] px-3 text-xs font-bold"
                      >
                        View Request
                        <AppIcon
                          icon="withicons-suite:chevron-right"
                          size="sm"
                          className="ml-1"
                        />
                      </Button>
                    </CardContent>
                  </Card>
                ))}

                <PaginationControls
                  page={returnPagination.page}
                  totalPages={returnPagination.totalPages}
                  total={returnPagination.total}
                  onPageChange={(nextPage) => {
                    setReturnPage(nextPage);
                    setLoading(true);
                  }}
                />
              </div>
            )}
          </TabsContent>
        </Tabs>
      )}

      <ReturnEquipmentDialog
        request={returnTarget}
        open={Boolean(returnTarget)}
        onOpenChange={(open) => {
          if (!open) setReturnTarget(null);
        }}
        onReturned={triggerReload}
      />
    </PageContainer>
  );
}

export default function StaffReturnsPage() {
  return (
    <ProtectedRoute allowedRoles={["STAFF", "ADMIN"]}>
      <ReturnsContent />
    </ProtectedRoute>
  );
}
