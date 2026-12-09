import { AppIcon } from "@/components/shared/app-icon";
import { SectionHeader } from "@/components/shared/page-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Link from "next/link";

const QUICK_ACTIONS = [
  {
    title: "Browse Equipment",
    description: "Explore available lab instruments and submit a request.",
    href: "/dashboard/equipment",
    icon: "withicons-suite:test-tube",
    primary: true,
  },
  {
    title: "My Borrowing Requests",
    description: "Check approval status or manage pending requests.",
    href: "/dashboard/requests",
    icon: "withicons-suite:clipboard-list",
    primary: false,
  },
  {
    title: "My Issued Equipment",
    description: "View items currently checked out to you and due dates.",
    href: "/dashboard/requests?status=ISSUED",
    icon: "withicons-suite:package",
    primary: false,
  },
] as const;

export function StudentQuickActions() {
  return (
    <section aria-label="Quick actions" className="space-y-3">
      <SectionHeader
        title="Quick Actions"
        description="Jump directly to common student workflows."
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {QUICK_ACTIONS.map((action) => (
          <Card key={action.title} className="min-w-0">
            <CardContent className="flex h-full flex-col justify-between gap-4 pt-4">
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-[var(--radius)] bg-accent text-primary dark:text-brand-mint">
                  <AppIcon icon={action.icon} size="lg" />
                </span>
                <div className="min-w-0 space-y-1">
                  <h3 className="truncate text-sm font-bold text-foreground">
                    {action.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {action.description}
                  </p>
                </div>
              </div>
              <Button
                variant={action.primary ? "default" : "outline"}
                render={<Link href={action.href} />}
                className="h-9 w-full justify-between rounded-[var(--radius)] px-3 text-xs font-bold"
              >
                <span>Open</span>
                <AppIcon icon="withicons-suite:chevron-right" size="sm" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}
