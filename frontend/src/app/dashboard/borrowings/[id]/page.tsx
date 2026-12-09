"use client";

import { ProtectedRoute } from "@/components/auth/protected-route";
import {
  ReviewRequestDialog,
  type ReviewAction,
} from "@/components/borrowing/review-request-dialog";
import { IssueEquipmentDialog } from "@/components/issuing/issue-equipment-dialog";
import { ReturnEquipmentDialog } from "@/components/returns/return-equipment-dialog";
import { AppIcon } from "@/components/shared/app-icon";
import { PageContainer, PageHeader } from "@/components/shared/page-shell";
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
import { getBorrowRequestById } from "@/lib/borrowing-api";
import { useAuth } from "@/providers/auth-provider";
import type { BorrowRequestDetail } from "@/types/borrowing";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

function formatDateTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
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

function StaffBorrowingDetailsContent() {
  const { user } = useAuth();
  const params = useParams<{ id: string }>();
  const requestId = typeof params?.id === "string" ? params.id : "";

  const [request, setRequest] = useState<BorrowRequestDetail | null>(null);
  const [loading, setLoading] = useState(Boolean(requestId));
  const [notFound, setNotFound] = useState(!requestId);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [reviewAction, setReviewAction] = useState<ReviewAction | null>(null);
  const [issueOpen, setIssueOpen] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);

  const handleReload = useCallback(() => {
    setLoading(true);
    setError(null);
    setNotFound(false);
    setRefreshKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!requestId) return;

    let active = true;
    const loadRequest = async () => {
      try {
        const data = await getBorrowRequestById(requestId);
        if (!active) return;
        setRequest(data);
        setError(null);
        setNotFound(false);
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiClientError && err.status === 404) {
          setNotFound(true);
          setError(null);
        } else if (err instanceof ApiClientError) {
          setError(err.message);
        } else {
          setError("Unable to load borrowing request details.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadRequest();
    return () => {
      active = false;
    };
  }, [requestId, refreshKey]);

  const canReview = Boolean(
    request && request.status === "PENDING" && user?.id !== request.userId,
  );
  const canIssue = Boolean(request && request.status === "APPROVED");
  const canReturn = Boolean(
    request && (request.status === "ISSUED" || request.status === "OVERDUE"),
  );

  return (
    <PageContainer>
      <div>
        <Button
          variant="ghost"
          size="sm"
          render={<Link href="/dashboard/borrowings" />}
          className="h-8 rounded-[var(--radius)] px-2 text-xs text-muted-foreground hover:text-foreground"
        >
          <AppIcon icon="withicons-suite:chevron-left" size="sm" className="mr-1" />
          Back to Borrowing Requests
        </Button>
      </div>

      {loading ? (
        <div className="space-y-4">
          <LoadingState rows={2} />
          <LoadingState rows={3} />
        </div>
      ) : notFound ? (
        <EmptyState
          title="Borrowing request not found"
          description="The requested borrowing record could not be found."
          action={
            <Button
              render={<Link href="/dashboard/borrowings" />}
              className="h-9 rounded-[var(--radius)] px-4 text-xs font-bold"
            >
              Return to Requests
            </Button>
          }
        />
      ) : error ? (
        <ErrorState
          title="Could not load borrowing request"
          message={error}
          onRetry={handleReload}
        />
      ) : request ? (
        <div className="space-y-6">
          <PageHeader
            title={request.equipment.name}
            description={`Request ID: ${request.id}`}
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={request.status} />
                {canReview ? (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setReviewAction("approve")}
                      className="h-9 rounded-[var(--radius)] px-3.5 text-xs font-bold"
                    >
                      Approve Request
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={() => setReviewAction("reject")}
                      className="h-9 rounded-[var(--radius)] px-3.5 text-xs font-bold"
                    >
                      Reject Request
                    </Button>
                  </>
                ) : null}
                {canIssue ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setIssueOpen(true)}
                    className="h-9 rounded-[var(--radius)] px-3.5 text-xs font-bold"
                  >
                    <AppIcon
                      icon="withicons-suite:package"
                      size="sm"
                      className="mr-1.5"
                    />
                    Issue Equipment
                  </Button>
                ) : null}
                {canReturn ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setReturnOpen(true)}
                    className="h-9 rounded-[var(--radius)] px-3.5 text-xs font-bold"
                  >
                    <AppIcon
                      icon="withicons-suite:rotate-ccw"
                      size="sm"
                      className="mr-1.5"
                    />
                    Process Return
                  </Button>
                ) : null}
              </div>
            }
          />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="min-w-0 space-y-6 lg:col-span-2">
              <Card className="min-w-0">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base font-bold">
                    <AppIcon icon="withicons-suite:clipboard-list" size="md" />
                    Request Information
                  </CardTitle>
                  <CardDescription>
                    Submitted on {formatDateTime(request.createdAt)}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-1">
                    <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                      Purpose
                    </p>
                    <p className="text-sm leading-relaxed text-foreground">
                      {request.purpose}
                    </p>
                  </div>

                  <dl className="grid grid-cols-1 gap-3 border-t border-border pt-4 sm:grid-cols-3">
                    <div className="rounded-[var(--radius)] border border-border bg-muted/30 p-3">
                      <dt className="text-xs text-muted-foreground">
                        Quantity
                      </dt>
                      <dd className="mt-1 text-sm font-bold text-foreground">
                        {request.quantity} unit{request.quantity === 1 ? "" : "s"}
                      </dd>
                    </div>
                    <div className="rounded-[var(--radius)] border border-border bg-muted/30 p-3">
                      <dt className="text-xs text-muted-foreground">
                        Borrow Date
                      </dt>
                      <dd className="mt-1 text-sm font-bold text-foreground">
                        {formatDate(request.requestedStart)}
                      </dd>
                    </div>
                    <div className="rounded-[var(--radius)] border border-border bg-muted/30 p-3">
                      <dt className="text-xs text-muted-foreground">
                        Expected Return
                      </dt>
                      <dd className="mt-1 text-sm font-bold text-foreground">
                        {formatDate(request.requestedEnd)}
                      </dd>
                    </div>
                  </dl>

                  {request.reviewedAt || request.reviewNote ? (
                    <div className="space-y-1.5 rounded-[var(--radius)] border border-border bg-muted/30 p-3 text-xs">
                      <p className="font-bold text-foreground">
                        Review Decision
                      </p>
                      {request.reviewedBy ? (
                        <p className="text-muted-foreground">
                          Reviewed by{" "}
                          <span className="font-medium text-foreground">
                            {request.reviewedBy.name}
                          </span>
                          {request.reviewedAt
                            ? ` on ${formatDateTime(request.reviewedAt)}`
                            : ""}
                        </p>
                      ) : null}
                      {request.reviewNote ? (
                        <p className="text-foreground">{request.reviewNote}</p>
                      ) : null}
                    </div>
                  ) : null}
                </CardContent>
              </Card>

              <Card className="min-w-0">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base font-bold">
                    <AppIcon icon="withicons-suite:history" size="md" />
                    Status Timeline
                  </CardTitle>
                  <CardDescription>
                    Complete audit trail for this borrowing request.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {request.history.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No history entries recorded.
                    </p>
                  ) : (
                    <ol className="space-y-4">
                      {request.history.map((entry) => (
                        <li
                          key={entry.id}
                          className="flex flex-col gap-1.5 border-l-2 border-primary/40 pl-3.5"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusBadge status={entry.toStatus} />
                            <time
                              dateTime={entry.createdAt}
                              className="text-xs text-muted-foreground"
                            >
                              {formatDateTime(entry.createdAt)}
                            </time>
                          </div>
                          {entry.note ? (
                            <p className="text-xs text-foreground">
                              {entry.note}
                            </p>
                          ) : null}
                          {entry.actor ? (
                            <p className="text-[11px] text-muted-foreground">
                              By {entry.actor.name} ({entry.actor.role})
                            </p>
                          ) : null}
                        </li>
                      ))}
                    </ol>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="min-w-0 space-y-6 lg:col-span-1">
              {request.user ? (
                <Card className="min-w-0">
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-base font-bold">
                      <AppIcon icon="withicons-suite:user" size="md" />
                      Requester
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-1 text-xs">
                    <p className="truncate text-sm font-bold text-foreground">
                      {request.user.name}
                    </p>
                    <p className="truncate text-muted-foreground">
                      {request.user.email}
                    </p>
                    <p className="text-muted-foreground">
                      Role:{" "}
                      <span className="font-medium text-foreground">
                        {request.user.role}
                      </span>
                    </p>
                  </CardContent>
                </Card>
              ) : null}

              <Card className="min-w-0">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base font-bold">
                    <AppIcon icon="withicons-suite:test-tube" size="md" />
                    Equipment
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-xs">
                  <p className="text-sm font-bold text-foreground">
                    {request.equipment.name}
                  </p>
                  <p className="font-mono text-muted-foreground">
                    {request.equipment.code}
                  </p>
                  {request.equipment.category ? (
                    <p className="text-muted-foreground">
                      Category:{" "}
                      <span className="font-medium text-foreground">
                        {request.equipment.category.name}
                      </span>
                    </p>
                  ) : null}
                  <Button
                    variant="outline"
                    size="sm"
                    render={
                      <Link
                        href={`/dashboard/equipment/${request.equipment.id}`}
                      />
                    }
                    className="mt-2 h-9 w-full justify-between rounded-[var(--radius)] text-xs font-bold"
                  >
                    <span>View Equipment</span>
                    <AppIcon icon="withicons-suite:chevron-right" size="sm" />
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>

          <ReviewRequestDialog
            requestId={request.id}
            action={reviewAction}
            equipmentName={request.equipment.name}
            requesterName={request.user?.name}
            open={Boolean(reviewAction)}
            onOpenChange={(open) => {
              if (!open) setReviewAction(null);
            }}
            onCompleted={handleReload}
          />
          <IssueEquipmentDialog
            request={request}
            open={issueOpen}
            onOpenChange={setIssueOpen}
            onIssued={handleReload}
          />
          <ReturnEquipmentDialog
            request={request}
            open={returnOpen}
            onOpenChange={setReturnOpen}
            onReturned={handleReload}
          />
        </div>
      ) : null}
    </PageContainer>
  );
}

export default function StaffBorrowingDetailsPage() {
  return (
    <ProtectedRoute allowedRoles={["STAFF", "ADMIN"]}>
      <StaffBorrowingDetailsContent />
    </ProtectedRoute>
  );
}
