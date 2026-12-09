import { AppIcon } from "@/components/shared/app-icon";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { StudentDashboardSummary } from "@/types/dashboard";

interface StudentSummaryCardsProps {
  summary: StudentDashboardSummary;
}

export function StudentSummaryCards({ summary }: StudentSummaryCardsProps) {
  const cards = [
    {
      label: "Pending Requests",
      value: summary.myPending,
      helper: "Awaiting staff review",
      icon: "withicons-suite:clipboard-list",
      accentClass: "bg-warning/15 text-warning-foreground dark:text-warning",
    },
    {
      label: "Approved Requests",
      value: summary.myApproved,
      helper: "Ready for lab pickup",
      icon: "withicons-suite:clipboard-check",
      accentClass: "bg-accent text-primary dark:text-brand-mint",
    },
    {
      label: "Currently Issued Equipment",
      value: summary.myIssued,
      helper: "Checked out to you",
      icon: "withicons-suite:package",
      accentClass: "bg-accent text-primary dark:text-brand-mint",
    },
    {
      label: "Overdue Equipment",
      value: summary.myOverdue,
      helper:
        summary.myOverdue > 0
          ? "Return as soon as possible"
          : "No overdue items",
      icon: "withicons-suite:alert-circle",
      accentClass:
        summary.myOverdue > 0
          ? "bg-destructive/15 text-destructive"
          : "bg-muted text-muted-foreground",
    },
  ] as const;

  return (
    <section
      aria-label="Borrowing summary"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {cards.map((card) => (
        <Card key={card.label} className="min-w-0">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="truncate text-sm font-medium text-muted-foreground">
              {card.label}
            </CardTitle>
            <span
              className={`flex size-9 shrink-0 items-center justify-center rounded-[var(--radius)] ${card.accentClass}`}
            >
              <AppIcon icon={card.icon} size="lg" />
            </span>
          </CardHeader>
          <CardContent className="space-y-1">
            <p className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {card.value}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {card.helper}
            </p>
          </CardContent>
        </Card>
      ))}
    </section>
  );
}
