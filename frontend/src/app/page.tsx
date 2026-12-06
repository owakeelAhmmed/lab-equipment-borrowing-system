import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Database,
  FlaskConical,
  Layers,
  Server,
  ShieldCheck,
} from "lucide-react";

const stackItems = [
  {
    title: "Frontend",
    description: "Next.js App Router, React, TypeScript, Tailwind CSS, shadcn/ui",
    icon: Layers,
  },
  {
    title: "Backend API",
    description: "Node.js, Express.js REST API, TypeScript",
    icon: Server,
  },
  {
    title: "Database",
    description: "PostgreSQL with Prisma ORM",
    icon: Database,
  },
  {
    title: "Authentication",
    description: "Centralized Better Auth on Express + React client",
    icon: ShieldCheck,
  },
] as const;

export default function HomePage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-muted/30 px-6 py-16">
      <div className="w-full max-w-3xl space-y-8">
        <header className="space-y-4 text-center">
          <div className="inline-flex items-center gap-2">
            <Badge variant="secondary" className="gap-1.5 px-3 py-1">
              <FlaskConical className="size-3.5" aria-hidden="true" />
              Web Database Programming (WDB)
            </Badge>
            <Badge variant="outline">Setup Complete</Badge>
          </div>

          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Lab Equipment Borrowing &amp; Tracking System
          </h1>

          <p className="mx-auto max-w-xl text-sm text-muted-foreground sm:text-base">
            Monorepo workspace initialized and ready for feature implementation.
            Core borrowing workflows, database models, and authentication routes
            will be built on top of this foundation.
          </p>
        </header>

        <section
          aria-label="System Architecture Overview"
          className="grid gap-4 sm:grid-cols-2"
        >
          {stackItems.map(({ title, description, icon: Icon }) => (
            <Card key={title}>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Icon
                    className="size-4 text-muted-foreground"
                    aria-hidden="true"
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
