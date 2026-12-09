"use client";

import { AppIcon } from "@/components/shared/app-icon";
import { FormField } from "@/components/shared/form-field";
import { PasswordInput } from "@/components/shared/password-input";
import { ErrorState } from "@/components/shared/state-feedback";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/providers/auth-provider";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

type AuthMode = "login" | "register";

export default function LandingPage() {
  const { signIn, signUp, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  const [mode, setMode] = useState<AuthMode>(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("mode") === "register") return "register";
    }
    return "login";
  });

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace("/dashboard");
    }
  }, [isAuthenticated, isLoading, router]);

  const switchMode = (nextMode: AuthMode) => {
    setError(null);
    setPassword("");
    setConfirmPassword("");
    setMode(nextMode);
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Please enter both your email and password.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await signIn({
        email: email.trim(),
        password,
        rememberMe,
      });

      if (!result.ok) {
        setError(result.error || "Sign in failed. Please try again.");
        return;
      }

      router.replace("/dashboard");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError("Full name must be at least 2 characters.");
      return;
    }

    if (!email.trim()) {
      setError("Please enter a valid email address.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await signUp({
        name: name.trim(),
        email: email.trim(),
        password,
      });

      if (!result.ok) {
        setError(result.error || "Registration failed. Please try again.");
        return;
      }

      router.replace("/dashboard");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main
      className="relative flex min-h-dvh w-full items-center overflow-x-hidden bg-cover bg-left-bottom bg-no-repeat px-4 py-10 sm:px-8 lg:px-12"
      style={{
        backgroundImage: "url('/images/auth/labtrack-auth-bg.png')",
      }}
    >
      {/* Subtle overlay for text readability without hiding artwork */}
      <div
        className="pointer-events-none absolute inset-0 bg-background/45 dark:bg-background/80"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto grid w-full max-w-6xl items-center gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left Section — Simple Branding */}
        <section className="space-y-5 lg:col-span-6">
          <div className="inline-flex items-center gap-2.5">
            <span className="flex size-10 items-center justify-center rounded-[var(--radius)] bg-primary text-primary-foreground">
              <AppIcon icon="withicons-suite:test-tube" size="lg" />
            </span>
            <span className="text-xl font-bold tracking-tight text-foreground">
              LabTrack
            </span>
          </div>

          <p className="text-xs font-bold uppercase tracking-wider text-primary">
            University Laboratory Management
          </p>

          <h1 className="text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl">
            Lab Equipment
            <br />
            <span className="text-primary">Borrowing &amp; Tracking</span>
            <br />
            System
          </h1>

          <p className="max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
            Manage laboratory equipment inventory, borrowing, issuing, and
            returns in one place.
          </p>
        </section>

        {/* Right Section — Authentication Card */}
        <section className="flex justify-center lg:col-span-6 lg:justify-end">
          <Card className="w-full max-w-md border-border bg-card shadow-lg">
            <CardHeader className="space-y-1">
              <CardTitle className="text-2xl font-bold">
                {mode === "login" ? "Sign In" : "Create Student Account"}
              </CardTitle>
              <CardDescription>
                {mode === "login"
                  ? "Access your LabTrack account"
                  : "Register as a student to borrow lab equipment"}
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-5">
              {error ? <ErrorState message={error} /> : null}

              {mode === "login" ? (
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <FormField id="landing-email" label="Email" required>
                    <Input
                      id="landing-email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@university.edu"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="h-10 rounded-[var(--radius)]"
                      disabled={submitting}
                      required
                    />
                  </FormField>

                  <FormField id="landing-password" label="Password" required>
                    <PasswordInput
                      id="landing-password"
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      disabled={submitting}
                      required
                    />
                  </FormField>

                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="landing-remember"
                      checked={rememberMe}
                      onCheckedChange={(checked) =>
                        setRememberMe(Boolean(checked))
                      }
                      disabled={submitting}
                    />
                    <Label
                      htmlFor="landing-remember"
                      className="cursor-pointer text-sm font-normal text-muted-foreground"
                    >
                      Remember me
                    </Label>
                  </div>

                  <Button
                    type="submit"
                    className="h-10 w-full rounded-[var(--radius)] font-bold"
                    disabled={submitting}
                  >
                    {submitting ? "Signing in..." : "Sign In"}
                  </Button>
                </form>
              ) : (
                <form onSubmit={handleRegisterSubmit} className="space-y-4">
                  <FormField id="register-name" label="Full Name" required>
                    <Input
                      id="register-name"
                      type="text"
                      autoComplete="name"
                      placeholder="Your full name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="h-10 rounded-[var(--radius)]"
                      disabled={submitting}
                      required
                    />
                  </FormField>

                  <FormField id="register-email" label="Email" required>
                    <Input
                      id="register-email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@university.edu"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="h-10 rounded-[var(--radius)]"
                      disabled={submitting}
                      required
                    />
                  </FormField>

                  <FormField id="register-password" label="Password" required>
                    <PasswordInput
                      id="register-password"
                      autoComplete="new-password"
                      placeholder="At least 8 characters"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      disabled={submitting}
                      required
                    />
                  </FormField>

                  <FormField
                    id="register-confirm-password"
                    label="Confirm Password"
                    required
                  >
                    <PasswordInput
                      id="register-confirm-password"
                      autoComplete="new-password"
                      placeholder="Re-enter your password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      disabled={submitting}
                      required
                    />
                  </FormField>

                  <Button
                    type="submit"
                    className="h-10 w-full rounded-[var(--radius)] font-bold"
                    disabled={submitting}
                  >
                    {submitting ? "Creating account..." : "Create Account"}
                  </Button>
                </form>
              )}

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-border" />
                <span className="mx-3 shrink-0 text-xs text-muted-foreground">
                  {mode === "login"
                    ? "Don't have an account?"
                    : "Already have an account?"}
                </span>
                <div className="flex-grow border-t border-border" />
              </div>

              <Button
                type="button"
                variant="outline"
                className="h-10 w-full rounded-[var(--radius)] font-bold"
                disabled={submitting}
                onClick={() =>
                  switchMode(mode === "login" ? "register" : "login")
                }
              >
                {mode === "login" ? "Create Account" : "Sign In"}
              </Button>
            </CardContent>
          </Card>
        </section>
      </div>
    </main>
  );
}
