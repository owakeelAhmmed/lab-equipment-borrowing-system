"use client";

import { AppIcon } from "@/components/shared/app-icon";
import { PageContainer, PageHeader } from "@/components/shared/page-shell";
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
import { listMyBorrowRequests } from "@/lib/borrowing-api";
import { deleteEquipment, getEquipmentById } from "@/lib/equipment-api";
import { useAuth } from "@/providers/auth-provider";
import type { BorrowRequestStatus } from "@/types/dashboard";
import type { EquipmentItem } from "@/types/equipment";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

function formatCurrencyBDT(amount: string | number): string {
  const num = typeof amount === "string" ? Number.parseFloat(amount) : amount;
  if (Number.isNaN(num)) return String(amount);
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
  }).format(num);
}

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

export default function EquipmentDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  const isStudent = user?.role === "STUDENT";
  const equipmentId = typeof params?.id === "string" ? params.id : "";

  const [item, setItem] = useState<EquipmentItem | null>(null);
  const [loading, setLoading] = useState(Boolean(equipmentId));
  const [notFound, setNotFound] = useState(!equipmentId);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [activeRequestStatus, setActiveRequestStatus] =
    useState<BorrowRequestStatus | null>(null);
  const [checkingActiveRequest, setCheckingActiveRequest] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleDelete = async () => {
    if (!item || !isAdmin || deleting) return;
    if (
      !window.confirm(
        `Delete "${item.name}" (${item.code})? This action cannot be undone.`,
      )
    ) {
      return;
    }
    setDeleting(true);
    try {
      await deleteEquipment(item.id);
      router.push("/dashboard/equipment");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete equipment.",
      );
      setDeleting(false);
    }
  };

  const handleRetry = useCallback(() => {
    setLoading(true);
    setError(null);
    setNotFound(false);
    setRefreshKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!equipmentId) {
      return;
    }

    let active = true;
    const loadItem = async () => {
      try {
        const data = await getEquipmentById(equipmentId);
        if (!active) return;
        setItem(data);
        setError(null);
        setNotFound(false);

        if (isStudent) {
          setCheckingActiveRequest(true);
          try {
            const myReqs = await listMyBorrowRequests({
              equipmentId,
              page: 1,
              limit: 10,
            });
            if (!active) return;
            const activeReq = myReqs.items.find(
              (r) =>
                r.status === "PENDING" ||
                r.status === "APPROVED" ||
                r.status === "ISSUED",
            );
            setActiveRequestStatus(activeReq ? activeReq.status : null);
          } catch {
            if (active) setActiveRequestStatus(null);
          } finally {
            if (active) setCheckingActiveRequest(false);
          }
        }
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiClientError && err.status === 404) {
          setNotFound(true);
          setError(null);
        } else if (err instanceof ApiClientError) {
          setError(err.message);
        } else {
          setError("Unable to load equipment details. Please try again.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadItem();
    return () => {
      active = false;
    };
  }, [equipmentId, isStudent, refreshKey]);

  const isBorrowable = Boolean(
    item && item.status === "AVAILABLE" && item.availableQuantity > 0,
  );

  return (
    <PageContainer>
      <div>
        <Button
          variant="ghost"
          size="sm"
          render={<Link href="/dashboard/equipment" />}
          className="h-8 rounded-[var(--radius)] px-2 text-xs text-muted-foreground hover:text-foreground"
        >
          <AppIcon icon="withicons-suite:chevron-left" size="sm" className="mr-1" />
          Back to Equipment Catalog
        </Button>
      </div>

      {loading ? (
        <div className="space-y-4">
          <LoadingState rows={2} />
          <LoadingState rows={3} />
        </div>
      ) : notFound ? (
        <EmptyState
          title="Equipment not found"
          description="The requested laboratory equipment item does not exist or may have been removed."
          action={
            <Button
              render={<Link href="/dashboard/equipment" />}
              className="h-9 rounded-[var(--radius)] px-4 text-xs font-bold"
            >
              Return to Catalog
            </Button>
          }
        />
      ) : error ? (
        <ErrorState
          title="Could not load equipment details"
          message={error}
          onRetry={handleRetry}
        />
      ) : item ? (
        <div className="space-y-6">
          <PageHeader
            title={item.name}
            description={`Equipment Code: ${item.code}`}
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={item.status} />
                <Badge
                  variant="secondary"
                  className="rounded-[var(--radius-sm)] px-2.5 py-0.5 text-xs"
                >
                  {item.category.name}
                </Badge>
                {isAdmin ? (
                  <>
                    <Link href={`/dashboard/equipment/${item.id}/edit`}>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="rounded-[var(--radius)]"
                      >
                        Edit
                      </Button>
                    </Link>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      disabled={deleting}
                      onClick={handleDelete}
                      className="rounded-[var(--radius)]"
                    >
                      {deleting ? "Deleting..." : "Delete"}
                    </Button>
                  </>
                ) : null}
              </div>
            }
          />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card className="min-w-0 lg:col-span-2">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base font-bold">
                  <AppIcon icon="withicons-suite:test-tube" size="md" />
                  Overview &amp; Specifications
                </CardTitle>
                <CardDescription>
                  Detailed inventory information for this laboratory item.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                {item.imageUrl ? (
                  <div className="overflow-hidden rounded-[var(--radius)] border border-border bg-muted/20">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-64 w-full object-cover"
                    />
                  </div>
                ) : null}

                <div className="space-y-1.5">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    Description
                  </h3>
                  <p className="text-sm leading-relaxed text-foreground">
                    {item.description ||
                      "No additional description provided for this equipment item."}
                  </p>
                </div>

                <dl className="grid grid-cols-1 gap-3 border-t border-border pt-4 sm:grid-cols-2">
                  <div className="rounded-[var(--radius)] border border-border bg-muted/30 p-3">
                    <dt className="text-xs text-muted-foreground">
                      Equipment Code
                    </dt>
                    <dd className="mt-1 truncate font-mono text-sm font-bold text-foreground">
                      {item.code}
                    </dd>
                  </div>

                  <div className="rounded-[var(--radius)] border border-border bg-muted/30 p-3">
                    <dt className="text-xs text-muted-foreground">Category</dt>
                    <dd className="mt-1 truncate text-sm font-bold text-foreground">
                      {item.category.name}
                    </dd>
                  </div>

                  <div className="rounded-[var(--radius)] border border-border bg-muted/30 p-3">
                    <dt className="text-xs text-muted-foreground">Location</dt>
                    <dd className="mt-1 truncate text-sm font-bold text-foreground">
                      {item.location || "Main Laboratory"}
                    </dd>
                  </div>

                  {item.purchasePrice !== undefined &&
                  item.purchasePrice !== null ? (
                    <div className="rounded-[var(--radius)] border border-border bg-muted/30 p-3">
                      <dt className="text-xs text-muted-foreground">
                        Purchase Price
                      </dt>
                      <dd className="mt-1 truncate text-sm font-bold text-foreground">
                        {formatCurrencyBDT(item.purchasePrice)}
                      </dd>
                    </div>
                  ) : null}

                  <div className="rounded-[var(--radius)] border border-border bg-muted/30 p-3">
                    <dt className="text-xs text-muted-foreground">
                      Last Updated
                    </dt>
                    <dd className="mt-1 truncate text-sm font-bold text-foreground">
                      {formatDate(item.updatedAt)}
                    </dd>
                  </div>
                </dl>
              </CardContent>
            </Card>

            <Card className="h-fit min-w-0">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base font-bold">
                  <AppIcon icon="withicons-suite:package" size="md" />
                  Availability &amp; Borrowing
                </CardTitle>
                <CardDescription>
                  Current stock status in the laboratory.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-3 rounded-[var(--radius)] border border-border bg-muted/30 p-3">
                  <div>
                    <p className="text-xs text-muted-foreground">Available</p>
                    <p className="mt-1 text-2xl font-bold text-primary dark:text-brand-mint">
                      {item.availableQuantity}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Total Units</p>
                    <p className="mt-1 text-2xl font-bold text-foreground">
                      {item.totalQuantity}
                    </p>
                  </div>
                </div>

                {typeof item._count?.borrowRequests === "number" ? (
                  <p className="text-xs text-muted-foreground">
                    Total historical requests:{" "}
                    <span className="font-bold text-foreground">
                      {item._count.borrowRequests}
                    </span>
                  </p>
                ) : null}

                {isStudent ? (
                  activeRequestStatus ? (
                    <div className="space-y-2">
                      <Button
                        type="button"
                        disabled
                        className="h-10 w-full rounded-[var(--radius)] text-sm font-bold"
                      >
                        Request to Borrow
                      </Button>
                      <p className="text-xs text-muted-foreground">
                        {activeRequestStatus === "PENDING"
                          ? "Your request is awaiting approval."
                          : activeRequestStatus === "APPROVED"
                            ? "Your request has been approved."
                            : "This equipment is currently issued to you."}
                      </p>
                    </div>
                  ) : isBorrowable && !checkingActiveRequest ? (
                    <Button
                      render={
                        <Link
                          href={`/dashboard/requests?equipmentId=${encodeURIComponent(item.id)}`}
                        />
                      }
                      className="h-10 w-full rounded-[var(--radius)] text-sm font-bold"
                    >
                      <AppIcon
                        icon="withicons-suite:clipboard-list"
                        size="sm"
                        className="mr-1.5"
                      />
                      Request to Borrow
                    </Button>
                  ) : (
                    <div className="space-y-2">
                      <Button
                        type="button"
                        disabled
                        className="h-10 w-full rounded-[var(--radius)] text-sm font-bold"
                      >
                        {checkingActiveRequest
                          ? "Checking request status..."
                          : "Request to Borrow"}
                      </Button>
                      {!checkingActiveRequest ? (
                        <p className="text-xs text-muted-foreground">
                          {item.status !== "AVAILABLE"
                            ? `This item is currently marked as ${item.status.toLowerCase()} and cannot be requested.`
                            : "All units are currently checked out. Please check back later."}
                        </p>
                      ) : null}
                    </div>
                  )
                ) : (
                  <p className="rounded-[var(--radius)] border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
                    Only student accounts can submit borrowing requests.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      ) : null}
    </PageContainer>
  );
}
