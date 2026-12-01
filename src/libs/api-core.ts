/**
 * Pieces shared by the browser client (api.ts) and the server client (api.server.ts).
 * No browser or Next.js imports here, so both sides can use it.
 */

const DEFAULT_ERROR = "Something went wrong. Please try again.";
const VALIDATION_ERROR = "Validation failed. Please check your inputs.";

export type FieldErrors = Record<string, string[]>;

export class ApiError extends Error {
    status: number;
    fieldErrors: FieldErrors;

    constructor(message: string, status: number, fieldErrors: FieldErrors = {}) {
        super(message);
        this.name = "ApiError";
        this.status = status;
        this.fieldErrors = fieldErrors;
    }
}

/** Pulls the most useful human-readable message out of a DRF-style error body. */
export function extractApiError(data: unknown): string {
    if (!data || typeof data !== "object") return DEFAULT_ERROR;
    const record = data as Record<string, unknown>;

    for (const key of ["detail", "message", "error"]) {
        const value = record[key];
        if (typeof value === "string" && value.trim()) return value;
    }

    const nonFieldErrors = record.non_field_errors ?? record.nonFieldErrors;
    if (Array.isArray(nonFieldErrors) && nonFieldErrors.length > 0) {
        return String(nonFieldErrors[0]);
    }

    for (const value of Object.values(record)) {
        if (Array.isArray(value) && value.length > 0) return String(value[0]);
        if (typeof value === "string" && value.trim()) return value;
    }

    return VALIDATION_ERROR;
}

/** Normalises `{ field: "msg" | ["msg", ...] }` into `{ field: ["msg", ...] }`. */
export function toFieldErrors(data: unknown): FieldErrors {
    const fieldErrors: FieldErrors = {};
    if (!data || typeof data !== "object") return fieldErrors;

    for (const [key, value] of Object.entries(data)) {
        if (Array.isArray(value)) {
            fieldErrors[key] = value.map(String);
        } else if (typeof value === "string") {
            fieldErrors[key] = [value];
        }
    }
    return fieldErrors;
}

export async function parseJson(res: Response): Promise<unknown> {
    if (res.status === 204) return null;
    const text = await res.text();
    if (!text) return null;
    try {
        return JSON.parse(text);
    } catch {
        return null;
    }
}

export type QueryValue = string | number | boolean | undefined;

export function buildQueryString(query?: Record<string, QueryValue>): string {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(query ?? {})) {
        if (value !== undefined) search.set(key, String(value));
    }
    return search.size > 0 ? `?${search}` : "";
}
