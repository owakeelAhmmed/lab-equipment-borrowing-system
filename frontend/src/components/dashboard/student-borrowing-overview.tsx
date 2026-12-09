import { AppIcon } from "@/components/shared/app-icon";
import { EmptyState } from "@/components/shared/state-feedback";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { BorrowingStatItem, BorrowRequestStatus } from "@/types/dashboard";
import Link from "next/link";

interface StudentBorrowingOverviewProps {
  statistics: BorrowingStatItem[];
}

const STATUS_BAR_CLASS: Record<BorrowRequestStatus, string> = {
  APPROVED: "bg-primary",
  RETURNED: "bg-primary",
  ISSUED: "bg-brand-mint",
  PENDING: "bg-warning",
  OVERDUE: "bg-destructive",
  REJECTED: "bg-destructive/75",
  CANCELLED: "bg-muted-foreground/50",
};

export function StudentBorrowingOverview({
  statistics,
}: StudentBorrowingOverviewProps) {
  const totalRequests = statistics.reduce((sum, item) => sum + item.count, 0);
  const sorted = [...statistics].sort((a, b) => b.count - a.count);

  return (
    <Card className="flex min-w-0 flex-col justify-between">
      <div>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base font-bold">
            <AppIcon icon="withicons-suite:layout-dashboard" size="md" />
            Borrowing Overview
          </CardTitle>
          <CardDescription>
            Status breakdown across your borrowing requests.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {totalRequests === 0 ? (
            <EmptyState
              title="No statistics yet"
              description="Submit your first equipment request to see your borrowing breakdown."
            />
          ) : (
            <div className="space-y-3.5">
              <div className="flex items-baseline justify-between border-b border-border pb-2.5">
                <span className="text-xs font-medium text-muted-foreground">
                  Total Requests
                </span>
                <span className="text-xl font-bold text-foreground">
                  {totalRequests}
                </span>
              </div>

              <div className="space-y-3">
                {sorted.map((stat) => {
                  const pct = Math.round((stat.count / totalRequests) * 100);
                  return (
                    <div key={stat.status} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <StatusBadge status={stat.status} />
                        <span className="font-medium text-foreground">
                          {stat.count}{" "}
                          <span className="text-muted-foreground">
                            ({pct}%)
                          </span>
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className={`h-full rounded-full transition-all ${STATUS_BAR_CLASS[stat.status]}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </div>
      <CardFooter className="border-t border-border bg-muted/30">
        <Button
          variant="link"
          render={<Link href="/dashboard/history" />}
          className="h-auto p-0 text-xs font-bold"
        >
          View full borrowing history
          <AppIcon icon="withicons-suite:chevron-right" size="sm" className="ml-1" />
        </Button>
      </CardFooter>
    </Card>
  );
}
