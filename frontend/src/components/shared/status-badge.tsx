import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<string, string> = {
  AVAILABLE: "border-success/30 bg-success/15 text-success",
  APPROVED: "border-success/30 bg-success/15 text-success",
  RETURNED: "border-success/30 bg-success/15 text-success",
  GOOD: "border-success/30 bg-success/15 text-success",
  PENDING: "border-warning/35 bg-warning/15 text-warning-foreground dark:text-warning",
  MAINTENANCE: "border-warning/35 bg-warning/15 text-warning-foreground dark:text-warning",
  DAMAGED: "border-warning/35 bg-warning/15 text-warning-foreground dark:text-warning",
  ISSUED: "border-info/30 bg-info/15 text-info",
  REJECTED: "border-destructive/30 bg-destructive/15 text-destructive",
  OVERDUE: "border-destructive/30 bg-destructive/15 text-destructive",
  LOST: "border-destructive/30 bg-destructive/15 text-destructive",
  RETIRED: "border-border bg-muted text-muted-foreground",
  CANCELLED: "border-border bg-muted text-muted-foreground",
};

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const normalized = status.toUpperCase();
  const style =
    STATUS_STYLES[normalized] ?? "border-border bg-muted text-muted-foreground";

  return (
    <Badge
      variant="outline"
      className={cn(
        "rounded-[var(--radius-sm)] px-2 py-0.5 text-xs font-medium",
        style,
        className,
      )}
    >
      {normalized.replaceAll("_", " ")}
    </Badge>
  );
}
