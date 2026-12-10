"use client";

import { AppIcon } from "@/components/shared/app-icon";
import { LoadingState } from "@/components/shared/state-feedback";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/providers/auth-provider";
import type { UserRole } from "@/types";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

interface ProtectedRouteProps {
  allowedRoles?: UserRole[];
  children: ReactNode;
}

export function ProtectedRoute({
  allowedRoles,
  children,
}: ProtectedRouteProps) {
  const { user, isAuthenticated, isLoading, isAccountInactive, authError, signOut } =
    useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (isLoading || isAccountInactive) {
      return;
    }

    if (!isAuthenticated) {
      const nextParam =
        pathname && pathname.startsWith("/") ? `?next=${encodeURIComponent(pathname)}` : "";
      router.replace(`/login${nextParam}`);
    }
  }, [isAuthenticated, isLoading, isAccountInactive, pathname, router]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <div className="w-full max-w-md space-y-4">
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <AppIcon icon="withicons-suite:test-tube" size="md" />
            <span>Verifying your session...</span>
          </div>
          <LoadingState rows={3} />
        </div>
      </div>
    );
  }

  if (isAccountInactive) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4 sm:p-6">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg font-bold">
              <AppIcon icon="withicons-suite:alert-circle" size="lg" />
              Account Inactive
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert variant="destructive">
              <AppIcon icon="withicons-suite:alert-circle" size="sm" />
              <AlertTitle>Access Restricted</AlertTitle>
              <AlertDescription>
                {authError ||
                  "Your account is inactive. Please contact an administrator."}
              </AlertDescription>
            </Alert>
            <Button
              type="button"
              variant="outline"
              className="h-10 w-full rounded-[var(--radius)]"
              onClick={async () => {
                await signOut();
                router.replace("/login");
              }}
            >
              <AppIcon icon="withicons-suite:log-out" size="sm" className="mr-1.5" />
              Sign out
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (authError && !isAccountInactive) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4 sm:p-6">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg font-bold">
              <AppIcon icon="withicons-suite:alert-circle" size="lg" />
              Session Verification Error
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert variant="destructive">
              <AppIcon icon="withicons-suite:alert-circle" size="sm" />
              <AlertTitle>Unable to verify session</AlertTitle>
              <AlertDescription>{authError}</AlertDescription>
            </Alert>
            <Button
              type="button"
              className="h-10 w-full rounded-[var(--radius)]"
              onClick={() => router.replace("/login")}
            >
              Return to Sign In
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <div className="w-full max-w-md space-y-4">
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <AppIcon icon="withicons-suite:test-tube" size="md" />
            <span>Redirecting to sign in...</span>
          </div>
          <LoadingState rows={2} />
        </div>
      </div>
    );
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg font-bold">
              <AppIcon icon="withicons-suite:shield-check" size="lg" />
              Access Denied
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Your account role (<strong>{user.role}</strong>) does not have
              permission to view this page.
            </p>
            <Button
              render={<Link href="/dashboard" />}
              className="h-10 w-full rounded-[var(--radius)]"
            >
              Return to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}
