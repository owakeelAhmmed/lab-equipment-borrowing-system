# Frontend Integration Guide

## 1. Environment & Base URL

In `frontend/.env.local`:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000
```

- All API calls and Better Auth client requests target `NEXT_PUBLIC_API_BASE_URL`.
- Never expose `BETTER_AUTH_SECRET` or `DATABASE_URL` in `frontend/`.

---

## 2. Better Auth & Cookie-Based Sessions

`frontend/src/lib/auth-client.ts` configures `createAuthClient({ baseURL: publicEnv.apiBaseUrl })`.

- **Sign Up**: `await authClient.signUp.email({ name, email, password })`
- **Sign In**: `await authClient.signIn.email({ email, password })`
- **Sign Out**: `await authClient.signOut()`
- **Session Hook**: `const { data: session, isPending } = useSession()`

The Express backend configures CORS with `origin: FRONTEND_URL` (`http://localhost:3000`) and `credentials: true`. Every `fetch` call to `/api/*` **must** include `credentials: "include"` (already handled by `apiFetch` in `frontend/src/lib/api-client.ts`).

---

## 3. Fetching Role & Handling Errors

Better Auth's session object contains basic user fields; fetch the full user profile including `role` (`STUDENT`, `STAFF`, `ADMIN`) from:

```ts
const user = await apiFetch<AuthenticatedUser>("/api/users/me");
```

`apiFetch` automatically unwraps `{ success: true, data }` and throws `ApiClientError(message, status, code, details)` on `{ success: false, error }`:
- `401 UNAUTHORIZED`: Redirect to `/login`.
- `403 FORBIDDEN` / `403 ACCOUNT_INACTIVE`: Show permission denied or inactive account notice.
- `400 VALIDATION_ERROR`: Display `error.details` field errors.
- `409 CONFLICT` / `INSUFFICIENT_STOCK` / `INVALID_STATUS_TRANSITION`: Show user-friendly conflict message.

---

## 4. Pagination & Filtering

Paginated endpoints (`/api/equipment`, `/api/borrowing`, `/api/borrowing/my`, `/api/issuing`, `/api/returns`, `/api/dashboard/recent-activities`) return:

```json
{
  "items": [],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 42,
    "totalPages": 3
  }
}
```
