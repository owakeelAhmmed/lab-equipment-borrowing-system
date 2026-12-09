"use client";

import { ProtectedRoute } from "@/components/auth/protected-route";
import { IssueEquipmentDialog } from "@/components/issuing/issue-equipment-dialog";
import { AppIcon } from "@/components/shared/app-icon";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ApiClientError } from "@/lib/api-client";
import { listAllBorrowRequests } from "@/lib/borrowing-api";
import { listIssuances } from "@/lib/issuing-returns-api";
import type { BorrowRequestListItem } from "@/types/borrowing";
import type { PaginationMeta } from "@/types/dashboard";
import type { IssuanceRecord } from "@/types/issuing-returns";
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

function IssuancesContent() {
  const [approvedPage, setApprovedPage] = useState(1);
  const [approvedItems, setApprovedItems] = useState<BorrowRequestListItem[]>(
    [],
  );
  const [approvedPagination, setApprovedPagination] = useState<PaginationMeta>({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  });

  const [issuancePage, setIssuancePage] = useState(1);
  const [issuances, setIssuances] = useState<IssuanceRecord[]>([]);
  const [issuancePagination, setIssuancePagination] = useState<PaginationMeta>({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [issueTarget, setIssueTarget] = useState<BorrowRequestListItem | null>(
    null,
  );

  const triggerReload = useCallback(() => {
    setLoading(true);
    setError(null);
    setRefreshKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let active = true;

    const loadData = async () => {
      try {
        const [approvedRes, issuancesRes] = await Promise.all([
          listAllBorrowRequests({
            status: "APPROVED",
            page: approvedPage,
            limit: PAGE_LIMIT,
          }),
          listIssuances(issuancePage, PAGE_LIMIT),
        ]);

        if (!active) return;
        setApprovedItems(approvedRes.items);
        setApprovedPagination(approvedRes.pagination);
        setIssuances(issuancesRes.items);
        setIssuancePagination(issuancesRes.pagination);
        setError(null);
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiClientError) {
          setError(err.message);
        } else {
          setError("Unable to load issuance data. Please try again.");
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
  }, [approvedPage, issuancePage, refreshKey]);

  return (
    <PageContainer>
      <PageHeader
        title="Equipment Issuing"
        description="Issue approved borrowing requests and review issued laboratory equipment records."
      />

      {loading ? (
        <LoadingState rows={4} />
      ) : error ? (
        <ErrorState
          title="Could not load issuances"
          message={error}
          onRetry={triggerReload}
        />
      ) : (
        <Tabs defaultValue="ready" className="space-y-4">
          <TabsList className="w-full sm:w-fit">
            <TabsTrigger value="ready">
              Ready to Issue ({approvedPagination.total})
            </TabsTrigger>
            <TabsTrigger value="records">
              Issuance Records ({issuancePagination.total})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="ready" className="space-y-4">
            {approvedItems.length === 0 ? (
              <EmptyState
                title="No approved requests awaiting issue"
                description="Approved borrowing requests will appear here when ready for handover."
              />
            ) : (
              <div className="space-y-3">
                {approvedItems.map((req) => (
                  <Card key={req.id} className="min-w-0">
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
                          type="button"
                          size="sm"
                          onClick={() => setIssueTarget(req)}
                          className="h-9 rounded-[var(--radius)] px-3.5 text-xs font-bold"
                        >
                          <AppIcon
                            icon="withicons-suite:package"
                            size="sm"
                            className="mr-1.5"
                          />
                          Issue Equipment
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
                ))}

                <PaginationControls
                  page={approvedPagination.page}
                  totalPages={approvedPagination.totalPages}
                  total={approvedPagination.total}
                  onPageChange={(nextPage) => {
                    setApprovedPage(nextPage);
                    setLoading(true);
                  }}
                />
              </div>
            )}
          </TabsContent>

          <TabsContent value="records" className="space-y-4">
            {issuances.length === 0 ? (
              <EmptyState
                title="No issuance records yet"
                description="Equipment issuance history will appear here once items are checked out."
              />
            ) : (
              <div className="space-y-3">
                {issuances.map((rec) => (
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
                          <StatusBadge status={rec.borrowRequest.status} />
                          <StatusBadge status={rec.conditionOut} />
                        </div>

                        <p className="truncate text-xs text-muted-foreground">
                          Student:{" "}
                          <strong className="text-foreground">
                            {rec.borrowRequest.user.name}
                          </strong>{" "}
                          · Issued by {rec.issuedBy.name}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          <span>
                            Qty:{" "}
                            <strong className="text-foreground">
                              {rec.borrowRequest.quantity}
                            </strong>
                          </span>
                          <span>
                            Issued:{" "}
                            <strong className="text-foreground">
                              {formatDate(rec.issuedAt)}
                            </strong>
                          </span>
                          <span>
                            Due:{" "}
                            <strong className="text-foreground">
                              {formatDate(rec.dueAt)}
                            </strong>
                          </span>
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
                  page={issuancePagination.page}
                  totalPages={issuancePagination.totalPages}
                  total={issuancePagination.total}
                  onPageChange={(nextPage) => {
                    setIssuancePage(nextPage);
                    setLoading(true);
                  }}
                />
              </div>
            )}
          </TabsContent>
        </Tabs>
      )}

      <IssueEquipmentDialog
        request={issueTarget}
        open={Boolean(issueTarget)}
        onOpenChange={(open) => {
          if (!open) setIssueTarget(null);
        }}
        onIssued={triggerReload}
      />
    </PageContainer>
  );
}

export default function StaffIssuancesPage() {
  return (
    <ProtectedRoute allowedRoles={["STAFF", "ADMIN"]}>
      <IssuancesContent />
    </ProtectedRoute>
  );
}
