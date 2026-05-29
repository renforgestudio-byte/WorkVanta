/**
 * Pure helpers for validating post-auth redirect targets.
 *
 * No `server-only` import and no runtime dependencies — this module is safe to
 * import from the edge middleware, server components, server actions, and client
 * components alike. Its only job is to neutralize open-redirect attempts coming
 * through a user-controlled `next` parameter.
 */

// `next` must never bounce the user back into the auth flow itself — that causes
// redirect loops (e.g. /login?next=/login). Invite links (/invite/...) are NOT
// in this list and remain valid destinations.
const BLOCKED_NEXT_PREFIXES = [
  "/login",
  "/signup",
  "/auth",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
];

/**
 * True if the string contains an ASCII control character (0x00–0x1F or 0x7F).
 * These are used to smuggle a second URL or break out of the path. Implemented
 * with charCodeAt rather than a regex literal so no control byte lives in source.
 */
function hasControlChars(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

/**
 * Returns a safe internal path, or `null` when the input cannot be trusted.
 *
 * Accepts only absolute internal paths (`/app/...`). Rejects:
 *   - absolute URLs (`https://evil.com`)
 *   - protocol-relative URLs (`//evil.com`)
 *   - backslash tricks (`/\evil.com`)
 *   - control characters / whitespace injection
 *   - paths that loop back into the auth flow
 */
export function sanitizeNextPath(
  next: string | null | undefined
): string | null {
  if (!next) return null;

  const value = next.trim();
  if (value.length === 0 || value.length > 512) return null;

  // Must be an absolute internal path.
  if (!value.startsWith("/")) return null;

  // Protocol-relative ("//host") and backslash ("/\host") both resolve to an
  // external origin in browsers.
  if (value.startsWith("//") || value.startsWith("/\\")) return null;

  // No control chars or whitespace — these can be used to smuggle a second URL.
  if (hasControlChars(value) || /\s/.test(value)) return null;

  const pathOnly = value.split(/[?#]/)[0];
  if (
    BLOCKED_NEXT_PREFIXES.some(
      (prefix) => pathOnly === prefix || pathOnly.startsWith(`${prefix}/`)
    )
  ) {
    return null;
  }

  return value;
}
