import { AppIcon } from "@/components/shared/app-icon";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { EquipmentItem } from "@/types/equipment";
import Link from "next/link";

interface EquipmentCardProps {
  item: EquipmentItem;
}

export function EquipmentCard({ item }: EquipmentCardProps) {
  const isBorrowable =
    item.status === "AVAILABLE" && item.availableQuantity > 0;

  return (
    <Card className="flex h-full min-w-0 flex-col justify-between">
      <div className="space-y-3">
        <CardHeader className="space-y-2 pb-0">
          {item.imageUrl ? (
            <div className="aspect-video w-full overflow-hidden rounded-[var(--radius)] border border-border bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.imageUrl}
                alt={item.name}
                className="h-full w-full object-cover"
              />
            </div>
          ) : null}
          <div className="flex items-start justify-between gap-2">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-[var(--radius)] bg-accent text-primary dark:text-brand-mint">
              <AppIcon icon="withicons-suite:test-tube" size="lg" />
            </span>
            <StatusBadge status={item.status} />
          </div>

          <div className="min-w-0 space-y-1">
            <CardTitle className="truncate text-base font-bold text-foreground">
              {item.name}
            </CardTitle>
            <CardDescription className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
              <span className="font-mono text-muted-foreground">
                {item.code}
              </span>
              <span aria-hidden="true">·</span>
              <Badge
                variant="secondary"
                className="max-w-full truncate rounded-[var(--radius-sm)] px-2 py-0 text-[11px]"
              >
                {item.category.name}
              </Badge>
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-2.5 pt-1 text-xs">
          {item.description ? (
            <p className="line-clamp-2 leading-relaxed text-muted-foreground">
              {item.description}
            </p>
          ) : null}

          <div className="grid grid-cols-2 gap-2 rounded-[var(--radius)] border border-border bg-muted/40 p-2.5">
            <div className="min-w-0">
              <p className="text-[11px] text-muted-foreground">Availability</p>
              <p
                className={
                  isBorrowable
                    ? "truncate font-bold text-primary dark:text-brand-mint"
                    : "truncate font-bold text-muted-foreground"
                }
              >
                {item.availableQuantity} / {item.totalQuantity} units
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] text-muted-foreground">Location</p>
              <p className="truncate font-medium text-foreground">
                {item.location || "Main Lab"}
              </p>
            </div>
          </div>
        </CardContent>
      </div>

      <CardFooter className="border-t border-border bg-muted/20">
        <Button
          variant="outline"
          render={<Link href={`/dashboard/equipment/${item.id}`} />}
          className="h-9 w-full justify-between rounded-[var(--radius)] px-3 text-xs font-bold"
        >
          <span>View Details</span>
          <AppIcon icon="withicons-suite:chevron-right" size="sm" />
        </Button>
      </CardFooter>
    </Card>
  );
}
