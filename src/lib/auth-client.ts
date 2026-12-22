import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields, jwtClient } from "better-auth/client/plugins";
import { env } from "./env";

/**
 * Better Auth client configured for the EcoTrack Express backend.
 * Uses HttpOnly session cookies (credentials: "include") and the JWT plugin
 * for authenticating requests to protected Express API routes.
 */
export const authClient = createAuthClient({
  baseURL: typeof window !== "undefined" ? window.location.origin : env.apiUrl,
  fetchOptions: {
    credentials: "include",
  },
  plugins: [
    jwtClient(),
    inferAdditionalFields({
      user: {
        role: {
          type: "string",
          required: true,
          input: false,
        },
        phone: {
          type: "string",
          required: false,
          input: true,
        },
      },
    }),
  ],
});

export const { signIn, signUp, signOut, useSession, getSession } = authClient;
