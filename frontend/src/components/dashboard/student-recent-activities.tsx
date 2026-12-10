import { AppIcon } from "@/components/shared/app-icon";
import { EmptyState } from "@/components/shared/state-feedback";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { RecentActivityItem } from "@/types/dashboard";
import Link from "next/link";

interface StudentRecentActivitiesProps {
  activities: RecentActivityItem[];
}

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

function formatActionLabel(action: string): string {
  return action
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/^\w/, (c) => c.toUpperCase());
}

export function StudentRecentActivities({
  activities,
}: StudentRecentActivitiesProps) {
  return (
    <Card className="min-w-0">
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-0.5">
          <CardTitle className="flex items-center gap-2 text-base font-bold">
            <AppIcon icon="withicons-suite:history" size="md" />
            Recent Activities
          </CardTitle>
          <CardDescription>
            Your latest laboratory equipment borrowing updates.
          </CardDescription>
        </div>
        <Button
          variant="outline"
          size="sm"
          render={<Link href="/dashboard/history" />}
          className="w-fit shrink-0 rounded-[var(--radius)]"
        >
          View history
          <AppIcon icon="withicons-suite:chevron-right" size="sm" className="ml-1" />
        </Button>
      </CardHeader>
      <CardContent>
        {activities.length === 0 ? (
          <EmptyState
            title="No borrowing activity yet"
            description="Once you request or borrow laboratory equipment, your activity timeline will appear here."
            action={
              <Button
                render={<Link href="/dashboard/equipment" />}
                className="h-9 rounded-[var(--radius)] px-4 text-xs font-bold"
              >
                Browse Equipment
              </Button>
            }
          />
        ) : (
          <ul className="divide-y divide-border">
            {activities.map((item) => (
              <li
                key={item.id}
                className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-bold text-foreground">
                      {item.borrowRequest.equipment.name}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      ({item.borrowRequest.equipment.code})
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {formatActionLabel(item.action)}
                    {item.note ? ` · ${item.note}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end sm:gap-1">
                  <StatusBadge status={item.borrowRequest.status} />
                  <time
                    dateTime={item.createdAt}
                    className="text-xs text-muted-foreground"
                  >
                    {formatActivityDate(item.createdAt)}
                  </time>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
