"use client";

import { ApiClientError, apiFetch } from "@/lib/api-client";
import { authClient, useSession } from "@/lib/auth-client";
import type { AuthenticatedUser, UserRole } from "@/types";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export interface SignInInput {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface SignUpInput {
  name: string;
  email: string;
  password: string;
}

export interface AuthActionResult {
  ok: boolean;
  error?: string;
  code?: string;
}

interface AuthContextValue {
  user: AuthenticatedUser | null;
  role: UserRole | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isAccountInactive: boolean;
  authError: string | null;
  signIn: (input: SignInInput) => Promise<AuthActionResult>;
  signUp: (input: SignUpInput) => Promise<AuthActionResult>;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<AuthenticatedUser | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({
  children,
  initialUser = null,
}: {
  children: ReactNode;
  initialUser?: AuthenticatedUser | null;
}) {
  const {
    data: session,
    isPending: isSessionPending,
    refetch: refetchBetterAuthSession,
  } = useSession();

  const [user, setUser] = useState<AuthenticatedUser | null>(initialUser);
  const [isProfileLoading, setIsProfileLoading] = useState(false);
  const [isAccountInactive, setIsAccountInactive] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const fetchCurrentUser =
    useCallback(async (): Promise<AuthenticatedUser | null> => {
      setIsProfileLoading(true);
      setAuthError(null);
      setIsAccountInactive(false);
      try {
        const profile = await apiFetch<AuthenticatedUser>("/api/users/me");
        setUser(profile);
        return profile;
      } catch (err) {
        setUser(null);
        if (err instanceof ApiClientError) {
          if (err.code === "ACCOUNT_INACTIVE") {
            setIsAccountInactive(true);
            setAuthError(err.message);
          } else if (err.status !== 401) {
            setAuthError(err.message);
          }
        } else {
          setAuthError("Unable to verify your session. Please try again.");
        }
        return null;
      } finally {
        setIsProfileLoading(false);
      }
    }, []);

  useEffect(() => {
    if (isSessionPending || !session?.user?.id) {
      return;
    }

    let active = true;
    const loadProfile = async () => {
      setIsProfileLoading(true);
      setAuthError(null);
      setIsAccountInactive(false);
      try {
        const profile = await apiFetch<AuthenticatedUser>("/api/users/me");
        if (active) {
          setUser(profile);
        }
      } catch (err) {
        if (!active) return;
        setUser(null);
        if (err instanceof ApiClientError) {
          if (err.code === "ACCOUNT_INACTIVE") {
            setIsAccountInactive(true);
            setAuthError(err.message);
          } else if (err.status !== 401) {
            setAuthError(err.message);
          }
        } else {
          setAuthError("Unable to verify your session. Please try again.");
        }
      } finally {
        if (active) {
          setIsProfileLoading(false);
        }
      }
    };

    void loadProfile();
    return () => {
      active = false;
    };
  }, [session?.user?.id, isSessionPending]);

  const refreshSession =
    useCallback(async (): Promise<AuthenticatedUser | null> => {
      await refetchBetterAuthSession();
      return fetchCurrentUser();
    }, [refetchBetterAuthSession, fetchCurrentUser]);

  const signIn = useCallback(
    async ({
      email,
      password,
      rememberMe = true,
    }: SignInInput): Promise<AuthActionResult> => {
      setAuthError(null);
      setIsAccountInactive(false);

      const { error } = await authClient.signIn.email({
        email: email.trim(),
        password,
        rememberMe,
      });

      if (error) {
        const message =
          error.message || "Invalid email or password. Please try again.";
        return {
          ok: false,
          error: message,
          code: error.code,
        };
      }

      await refetchBetterAuthSession();
      const profile = await fetchCurrentUser();
      if (!profile) {
        return {
          ok: false,
          error:
            "Unable to load your account profile. Your account may be inactive.",
          code: isAccountInactive ? "ACCOUNT_INACTIVE" : "PROFILE_LOAD_FAILED",
        };
      }

      return { ok: true };
    },
    [fetchCurrentUser, isAccountInactive, refetchBetterAuthSession],
  );

  const signUp = useCallback(
    async ({
      name,
      email,
      password,
    }: SignUpInput): Promise<AuthActionResult> => {
      setAuthError(null);
      setIsAccountInactive(false);

      const { error } = await authClient.signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
      });

      if (error) {
        const message =
          error.message || "Registration failed. Please check your details.";
        return {
          ok: false,
          error: message,
          code: error.code,
        };
      }

      await refetchBetterAuthSession();
      const profile = await fetchCurrentUser();
      if (!profile) {
        return {
          ok: false,
          error:
            "Account created, but we could not load your profile. Please sign in.",
        };
      }

      return { ok: true };
    },
    [fetchCurrentUser, refetchBetterAuthSession],
  );

  const signOut = useCallback(async () => {
    try {
      await authClient.signOut();
    } finally {
      setUser(null);
      setIsAccountInactive(false);
      setAuthError(null);
    }
  }, []);

  const hasSession = Boolean(session?.user?.id) || Boolean(initialUser && user);
  const currentUser = hasSession ? user : null;
  const currentAccountInactive = hasSession ? isAccountInactive : false;
  const currentAuthError = hasSession ? authError : null;
  const needsProfileFetch =
    Boolean(session?.user?.id) &&
    currentUser?.id !== session?.user?.id &&
    !currentAccountInactive &&
    !currentAuthError;
  const isLoading =
    (isSessionPending && !initialUser) ||
    (hasSession && (isProfileLoading || needsProfileFetch));

  const value = useMemo<AuthContextValue>(
    () => ({
      user: currentUser,
      role: currentUser?.role ?? null,
      isAuthenticated: Boolean(currentUser && currentUser.isActive),
      isLoading,
      isAccountInactive: currentAccountInactive,
      authError: currentAuthError,
      signIn,
      signUp,
      signOut,
      refreshSession,
    }),
    [
      currentUser,
      isLoading,
      currentAccountInactive,
      currentAuthError,
      signIn,
      signUp,
      signOut,
      refreshSession,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return ctx;
}
