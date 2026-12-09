import { AppIcon } from "@/components/shared/app-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import Link from "next/link";

const stackItems = [
  {
    title: "Frontend",
    description: "Next.js App Router, React, TypeScript, Tailwind CSS, shadcn/ui",
    icon: "withicons-suite:layers",
  },
  {
    title: "Backend API",
    description: "Node.js, Express.js REST API, TypeScript",
    icon: "withicons-suite:server",
  },
  {
    title: "Database",
    description: "PostgreSQL with Prisma ORM",
    icon: "withicons-suite:database",
  },
  {
    title: "Authentication",
    description: "Centralized Better Auth on Express + React client",
    icon: "withicons-suite:shield-check",
  },
] as const;

export default function HomePage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-background px-6 py-16">
      <div className="w-full max-w-3xl space-y-8">
        <header className="space-y-4 text-center">
          <div className="inline-flex items-center gap-2">
            <Badge className="gap-1.5 px-3 py-1">
              <AppIcon icon="withicons-suite:flask-conical" size={14} />
              Web Database Programming (WDB)
            </Badge>
            <Badge
              variant="outline"
              className="border-brand-mint/60 bg-accent text-accent-foreground"
            >
              Setup Complete
            </Badge>
          </div>

          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Lab Equipment Borrowing &amp; Tracking System
          </h1>

          <p className="mx-auto max-w-xl text-sm text-muted-foreground sm:text-base">
            University laboratory equipment inventory, borrowing requests,
            issuing, and returns tracking platform.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button
              render={<Link href="/login" />}
              className="h-10 rounded-[var(--radius)] px-5 font-bold"
            >
              Sign in
            </Button>
            <Button
              variant="outline"
              render={<Link href="/register" />}
              className="h-10 rounded-[var(--radius)] px-5 font-medium"
            >
              Create account
            </Button>
          </div>
        </header>

        <section
          aria-label="System Architecture Overview"
          className="grid gap-4 sm:grid-cols-2"
        >
          {stackItems.map(({ title, description, icon }) => (
            <Card key={title}>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <AppIcon
                    icon={icon}
                    size="sm"
                    className="text-primary dark:text-brand-mint"
                  />
                  {title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>{description}</CardDescription>
              </CardContent>
            </Card>
          ))}
        </section>

        <footer className="text-center text-xs text-muted-foreground">
          Frontend: <code>apps/web</code> · API: <code>apps/api</code> · Shared
          Types: <code>packages/shared</code>
        </footer>
      </div>
    </main>
  );
}
