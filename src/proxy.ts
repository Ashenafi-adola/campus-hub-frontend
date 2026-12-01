import { NextResponse, type NextRequest } from "next/server";
import { accessNeedsRefresh, refreshToken, TokenRefreshError } from "@/libs/auth/tokens";
import { buildCsp, newNonce } from "@/libs/security";

const SECURE_COOKIES = process.env.NODE_ENV === "production";
const PREFIX = SECURE_COOKIES ? "__Host-" : "";
const ACCESS_COOKIE = `${PREFIX}campus_hub_access`;
const REFRESH_COOKIE = `${PREFIX}campus_hub_refresh`;

/**
 * Runs before every page request. It does two jobs:
 *  1. adds a per-request CSP nonce (so inline scripts can't be injected), and
 *  2. refreshes an expiring session cookie before the page renders.
 */
export async function proxy(request: NextRequest) {
    const nonce = newNonce();
    const csp = buildCsp(nonce);

    // Called after any cookie changes so the page render sees the fresh cookies.
    const forward = () => {
        const headers = new Headers(request.headers);
        headers.set("x-nonce", nonce); // read by the root layout for its inline script
        headers.set("content-security-policy", csp); // Next adds the nonce to its own scripts
        const response = NextResponse.next({ request: { headers } });
        response.headers.set("Content-Security-Policy", csp);
        return response;
    };

    const access = request.cookies.get(ACCESS_COOKIE)?.value;
    const refresh = request.cookies.get(REFRESH_COOKIE)?.value;
    if (!refresh || !accessNeedsRefresh(access)) return forward();

    try {
        const tokens = await refreshToken(refresh);
        request.cookies.set(ACCESS_COOKIE, tokens.access);
        request.cookies.set(REFRESH_COOKIE, tokens.refresh);

        const response = forward();
        response.cookies.set(ACCESS_COOKIE, tokens.access, {
            httpOnly: true,
            secure: SECURE_COOKIES,
            sameSite: "lax",
            path: "/",
            maxAge: 15 * 60,
        });
        response.cookies.set(REFRESH_COOKIE, tokens.refresh, {
            httpOnly: true,
            secure: SECURE_COOKIES,
            sameSite: "lax",
            path: "/",
            maxAge: 14 * 24 * 60 * 60,
        });
        return response;
    } catch (error) {
        if (error instanceof TokenRefreshError && (error.status === 401 || error.status === 403)) {
            request.cookies.delete(ACCESS_COOKIE);
            request.cookies.delete(REFRESH_COOKIE);
            const response = forward();
            response.cookies.delete(ACCESS_COOKIE);
            response.cookies.delete(REFRESH_COOKIE);
            return response;
        }
        return forward();
    }
}

export const config = {
    matcher: [
        {
            source: "/((?!api|_next/static|_next/image|favicon.ico).*)",
            // Don't burn a nonce (or a token refresh) on link prefetches.
            missing: [
                { type: "header", key: "next-router-prefetch" },
                { type: "header", key: "purpose", value: "prefetch" },
            ],
        },
    ],
};
