/**
 * Where the Next.js *server* reaches the Django API (token refresh, login, the /api/proxy
 * route, server-side page fetches). Must include the API prefix, e.g. http://backend:8000/api/v1
 *
 * Prefers API_INTERNAL_URL, which is read at runtime from the container's environment.
 * NEXT_PUBLIC_API_URL is the fallback, but Next bakes it in at *build* time.
 * `||` (not `??`) so an empty value counts as "not set" instead of silently winning.
 */
export function apiBaseUrl(): string {
    return (process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1").replace(
        /\/+$/,
        ""
    );
}
