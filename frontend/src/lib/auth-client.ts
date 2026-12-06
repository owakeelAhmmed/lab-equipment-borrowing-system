import { createAuthClient } from "better-auth/react";
import { publicEnv } from "./env";

/**
 * Centralized Better Auth React client.
 * Communicates with the independent Express backend.
 */
export const authClient = createAuthClient({
  baseURL: publicEnv.apiBaseUrl,
});

export const { signIn, signUp, signOut, useSession } = authClient;
