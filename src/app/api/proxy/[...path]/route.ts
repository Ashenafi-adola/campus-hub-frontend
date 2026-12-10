import { NextResponse, type NextRequest } from "next/server";
import { apiBaseUrl } from "@/libs/api-url";
import { rejectCrossOrigin } from "@/libs/auth/route-helper";
import { ACCESS_COOKIES, REFRESH_COOKIES, clearSessionCookies, setSessionCookies } from "@/libs/auth/session";
import { accessNeedsRefresh, refreshToken, TokenRefreshError } from "@/libs/auth/tokens";
import { refreshOnce } from "@/libs/auth/refresh-lock";
import type { AuthTokens } from "@/libs/auth/types";

/**
 * Authenticated pass-through to the Django API.
 *
 * The browser calls /api/proxy/<path>. We read the httpOnly session cookie here,
 * add the Authorization header on the server, and stream the answer back. The
 * access token therefore never reaches client-side JavaScript.
 *
 * Hardening: only allow-listed API paths, only known methods, same-origin
 * requests only, backend cookies/redirects never forwarded, 5xx bodies hidden.
 */

export const dynamic = "force-dynamic";

const API_URL = apiBaseUrl();

const MAX_BODY_BYTES = 25 * 1024 * 1024;
const UPSTREAM_TIMEOUT_MS = 60_000;

/** Needs a signed-in user. */
const PROTECTED: RegExp[] = [
    /^(posts|polls|communities|categories|comments|bookmarks)(\/|$)/,
    /^auth\/(profile\/[^/]+|account(?:\/[^/]+)?|change-password)\/?$/,
    /^auth\/account\/[^/]+\/change_password\/?$/,
];

/** Public endpoints: never receive the user's token. */
const PUBLIC: RegExp[] = [/^auth\/(register|verify|password-reset(\/confirm)?)\/?$/];

const SEGMENT = /^[A-Za-z0-9._~@+-]+$/;

type Ctx = { params: Promise<{ path: string[] }> };

function json(detail: string, status: number): NextResponse {
    return NextResponse.json({ detail }, { status, headers: { "Cache-Control": "no-store" } });
}

function cleanPath(segments: string[]): string | null {
    if (segments.length === 0) return null;
    for (const segment of segments) {
        // Params arrive decoded, so "%2e%2e" shows up here as ".." and is rejected.
        if (segment === "." || segment === ".." || !SEGMENT.test(segment)) return null;
    }
    return segments.join("/");
}

async function handler(request: NextRequest, { params }: Ctx): Promise<NextResponse> {
    const blocked = rejectCrossOrigin(request);
    if (blocked) return blocked;

    const path = cleanPath((await params).path ?? []);
    if (!path) return json("Not found.", 404);

    const isPublic = PUBLIC.some((re) => re.test(path));
    const isProtected = PROTECTED.some((re) => re.test(path));
    if (!isPublic && !isProtected) return json("Not found.", 404);

    const hasBody = request.method !== "GET" && request.method !== "DELETE";
    const declaredLength = Number(request.headers.get("content-length") ?? 0);
    if (hasBody && declaredLength > MAX_BODY_BYTES) return json("Upload is too large.", 413);

    // ---- session: use the cookie, refreshing it first if it is about to expire ----
    let access = request.cookies.get(ACCESS_COOKIES)?.value;
    const refresh = request.cookies.get(REFRESH_COOKIES)?.value;
    let renewed: AuthTokens | null = null;
    let sessionDead = false;

    if (isProtected) {
        if (accessNeedsRefresh(access)) {
            if (!refresh) return json("Not signed in.", 401);
            try {
                const result = await refreshOnce(refresh, () => refreshToken(refresh));
                renewed = { access: result.access, refresh: result.refresh ?? refresh };
                access = renewed.access;
            } catch (error) {
                if (error instanceof TokenRefreshError && (error.status === 401 || error.status === 403)) {
                    sessionDead = true;
                } else {
                    return json("Campus-hub is having trouble right now. Try again shortly.", 502);
                }
            }
        }
        if (sessionDead || !access) {
            const res = json("Your session has expired. Please sign in again.", 401);
            clearSessionCookies(res);
            return res;
        }
    }

    // ---- build the upstream request ----
    const headers = new Headers();
    const contentType = request.headers.get("content-type");
    if (contentType) headers.set("Content-Type", contentType);
    headers.set("Accept", request.headers.get("accept") ?? "application/json");
    if (isProtected && access) headers.set("Authorization", `Bearer ${access}`);
    if (process.env.TRUST_PROXY_HEADERS === "true") {
        const forwarded = request.headers.get("x-forwarded-for") ?? request.headers.get("x-real-ip");
        if (forwarded) headers.set("X-Forwarded-For", forwarded);
    }

    // Send the body with a Content-Length instead of streaming it. Streaming makes Node use
    // chunked transfer encoding, which Django's server rejects ("Bad request syntax").
    let body: ArrayBuffer | undefined;
    if (hasBody) {
        body = await request.arrayBuffer();
        if (body.byteLength > MAX_BODY_BYTES) return json("Upload is too large.", 413);
    }

    let upstream: Response;
    try {
        // The Django API wants a trailing slash; the browser sends paths without one.
        upstream = await fetch(`${API_URL}/${path}/${request.nextUrl.search}`, {
            method: request.method,
            headers,
            body,
            redirect: "manual",
            cache: "no-store",
            signal: AbortSignal.any([request.signal, AbortSignal.timeout(UPSTREAM_TIMEOUT_MS)]),
        });
    } catch {
        return json("Couldn't reach campus-hub. Try again shortly.", 502);
    }

    // Never leak backend internals (stack traces, debug pages) or follow its redirects.
    if (upstream.status >= 500 || (upstream.status >= 300 && upstream.status < 400)) {
        const status = upstream.status >= 500 ? upstream.status : 502;
        const res = json("Campus-hub is having trouble right now. Try again shortly.", status);
        if (renewed) setSessionCookies(res, renewed);
        return res;
    }

    const responseHeaders = new Headers({ "Cache-Control": "no-store" });
    const upstreamType = upstream.headers.get("content-type");
    if (upstreamType) responseHeaders.set("Content-Type", upstreamType);
    const retryAfter = upstream.headers.get("retry-after");
    if (retryAfter) responseHeaders.set("Retry-After", retryAfter);

    const noBody = upstream.status === 204 || upstream.status === 205 || upstream.status === 304;
    const res = new NextResponse(noBody ? null : upstream.body, {
        status: upstream.status,
        headers: responseHeaders,
    });
    if (renewed) setSessionCookies(res, renewed);
    return res;
}

export { handler as GET, handler as POST, handler as PUT, handler as PATCH, handler as DELETE };
