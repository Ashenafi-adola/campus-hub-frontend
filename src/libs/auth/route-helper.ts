import { NextResponse } from "next/server";
import { AuthApiError } from "../types";


const BLOCKED = () => NextResponse.json({ detail: "Request blocked." }, { status: 403 });

/**
 * CSRF guard for cookie-authenticated, state-changing requests.
 * Browsers always send `Sec-Fetch-Site` and (on POST/PUT/PATCH/DELETE) `Origin`,
 * so a cross-site page can't forge either. Extra hosts that are allowed to call
 * us (for example when a reverse proxy rewrites Host) go in ALLOWED_ORIGINS,
 * comma separated, e.g. "https://campushub.example.com".
 */
export function rejectCrossOrigin(request: Request): NextResponse | null {
    const site = request.headers.get("sec-fetch-site");
    if (site && site !== "same-origin" && site !== "none") return BLOCKED();

    const origin = request.headers.get("origin");
    if (!origin) return null;

    const allowed = (process.env.ALLOWED_ORIGINS ?? "")
        .split(",")
        .map((o) => o.trim())
        .filter(Boolean);
    if (allowed.includes(origin)) return null;

    try {
        if (new URL(origin).host === request.headers.get("host")) return null;
    } catch {
        /* malformed Origin header: fall through and block */
    }
    return BLOCKED();
}

export function errorResponse(error: unknown): NextResponse {
    if (error instanceof SyntaxError){
        return NextResponse.json(
            { detail: "Invalid JSON in the request body"},
            { status: 400 },

        )
    }
    if (error instanceof AuthApiError) {
        return NextResponse.json(
            { detail: error.detail, code: error.code, fieldErrors: error.fieldErrors},
            { status: error.status },
        )
    }
    return NextResponse.json(
        { detail: "Campus-hub is having trouble right now. Try again shortly" },
        { status: 502 },
    )
}