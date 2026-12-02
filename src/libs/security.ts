/** Builds the Content-Security-Policy for one response. Edge-safe: no Node-only APIs. */

const isDev = process.env.NODE_ENV === "development";

function originOf(url: string | undefined): string | null {
    if (!url) return null;
    try {
        return new URL(url).origin;
    } catch {
        return null;
    }
}

export function buildCsp(nonce: string): string {
    // Where uploaded images and avatars are served from (the Django API / media host).
    const apiOrigin = originOf(process.env.NEXT_PUBLIC_API_URL);
    const cloudinaryOrigin = originOf(process.env.NEXT_PUBLIC_CLOUDINARY_URL);
    const mediaOrigins = [
        apiOrigin,
        cloudinaryOrigin,
        "https://res.cloudinary.com",
        "https://images.unsplash.com",
    ].filter(Boolean).join(" ");

    const directives: Record<string, string> = {
        "default-src": "'self'",
        // The nonce lets Next's own scripts (and our theme script) run; 'strict-dynamic'
        // lets those load their chunks. Injected inline scripts without the nonce are blocked.
        "script-src": `'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
        // Tailwind ships a stylesheet, but React inline style="" attributes need this.
        "style-src": "'self' 'unsafe-inline'",
        "img-src": `'self' blob: data: ${mediaOrigins}`.trim(),
        "font-src": "'self'",
        // The browser talks to our own /api routes only. The API origin is allowed solely so the
        // post editor can re-download an existing image; Next dev needs ws: for hot reload.
        "connect-src": `'self' ${apiOrigin ?? ""}${isDev ? " ws:" : ""}`.trim(),
        "media-src": "'self'",
        "object-src": "'none'",
        "base-uri": "'self'",
        "form-action": "'self'",
        "frame-ancestors": "'none'",
    };

    return Object.entries(directives)
        .map(([name, value]) => `${name} ${value}`)
        .join("; ");
}

export function newNonce(): string {
    return btoa(crypto.randomUUID());
}
