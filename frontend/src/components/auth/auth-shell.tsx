"use client";

import { AppIcon } from "@/components/shared/app-icon";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import Link from "next/link";
import type { ReactNode } from "react";

interface AuthShellProps {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthShell({
  title,
  description,
  children,
  footer,
}: AuthShellProps) {
  return (
    <div className="flex min-h-screen w-full flex-col bg-background text-foreground">
      <header className="flex h-[var(--header-height)] w-full items-center justify-between border-b border-border bg-card/95 px-4 backdrop-blur sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-[var(--radius-sm)] text-foreground"
        >
          <AppIcon
            icon="withicons-suite:test-tube"
            size="lg"
            className="text-primary"
          />
          <span className="truncate text-base font-bold tracking-tight">
            LabTrack
          </span>
        </Link>
        <ThemeToggle />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-md space-y-6">
          <Card className="w-full shadow-xs">
            <CardHeader className="space-y-1.5 pb-2">
              <CardTitle className="text-xl font-bold tracking-tight">
                {title}
              </CardTitle>
              <CardDescription>{description}</CardDescription>
            </CardHeader>
            <CardContent>{children}</CardContent>
            {footer ? (
              <CardFooter className="justify-center border-t border-border bg-muted/30 py-3.5 text-sm text-muted-foreground">
                {footer}
              </CardFooter>
            ) : null}
          </Card>
        </div>
      </main>
    </div>
  );
}
