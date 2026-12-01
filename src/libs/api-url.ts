/**
 * Where the Next.js *server* reaches the Django API (token refresh, login, the /api/proxy
 * route, server-side page fetches).
 *
 * The Django API lives under a prefix (http://host:8000/api/v1). A common mistake is to give
 * only the host (http://host:8000), which makes every call 404 on "/auth/...", "/posts/...".
 * So when the configured URL has no path at all, the default prefix is added for you.
 * Set API_PREFIX to change it (API_PREFIX= with nothing after it turns this off).
 *
 * Prefers API_INTERNAL_URL (read at runtime from the container environment).
 * NEXT_PUBLIC_API_URL is the fallback, but Next bakes that one in at *build* time.
 * `||` (not `??`) so an empty value counts as "not set" instead of silently winning.
 */
const DEFAULT_PREFIX = "/api/v1";

let logged = false;

export function apiBaseUrl(): string {
    const raw = (
        process.env.API_INTERNAL_URL ||
        process.env.NEXT_PUBLIC_API_URL ||
        "http://localhost:8000"
    ).trim();

    let base = raw.replace(/\/+$/, "");
    try {
        const url = new URL(raw);
        const prefix = process.env.API_PREFIX ?? DEFAULT_PREFIX;
        if (url.pathname.replace(/\/+$/, "") === "" && prefix) {
            url.pathname = prefix.startsWith("/") ? prefix : `/${prefix}`;
        }
        base = `${url.origin}${url.pathname}`.replace(/\/+$/, "");
    } catch {
        /* not a valid absolute URL: use it as given and let the first request fail visibly */
    }

    if (!logged) {
        logged = true;
        // One line at startup so `docker logs` shows what the server will call.
        console.info(`[campushub] API base URL: ${base}`);
    }
    return base;
}
