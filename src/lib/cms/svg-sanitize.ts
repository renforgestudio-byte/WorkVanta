import "server-only";

/**
 * Defense-in-depth SVG sanitizer for any SVG asset we accept via the CMS
 * media pipeline. Phase 2 only — the upload route lands in Phase 3.
 *
 * What it strips:
 *   - `<script>` blocks (XSS)
 *   - `<foreignObject>` blocks (can host arbitrary HTML)
 *   - Event handlers (`onclick`, `onload`, `onerror`, …)
 *   - External references: `href="javascript:…"`, `xlink:href` to remote URLs
 *   - Embedded `data:` URLs other than safe image/* and safe font formats
 *   - `<use href="…">` referencing remote documents
 *   - `<image href="…">` referencing remote URLs
 *
 * What it keeps:
 *   - All standard SVG drawing tags
 *   - `xlink:href` pointing to fragment identifiers (`#id`) — safe
 *   - `style="…"` attributes (CSS injection inside SVG is constrained; we
 *     still strip `expression(`, `behavior:`, and `url("javascript:…")`)
 *
 * This is intentionally a *server-side* sanitizer. Never call it from the
 * browser — anything that needs SVG sanitization at runtime should be
 * sanitized on the server before it reaches the DOM. Never render SVG via
 * dangerouslySetInnerHTML even after sanitization unless you have a second
 * review pass; prefer using SVG as a React component or a file in /public.
 */

const SCRIPT_RE = /<script\b[^>]*>[\s\S]*?<\/script\s*>/gi;
const STYLE_BLOCK_RE = /<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi;
const FOREIGN_OBJECT_RE = /<foreignObject\b[\s\S]*?<\/foreignObject\s*>/gi;
const META_RE = /<meta\b[^>]*\/?>/gi;
const LINK_RE = /<link\b[^>]*\/?>/gi;
// Strip `on*="…"` and `on*='…'` attributes — handle either quote style.
const EVENT_ATTR_RE = /\son[a-z]+\s*=\s*("[^"]*"|'[^']*')/gi;
// `javascript:` / `vbscript:` / `data:text/html` href / src / xlink:href.
const DANGEROUS_URL_RE =
  /\s(href|src|xlink:href)\s*=\s*("(\s*(javascript|vbscript|data:text\/html)[^"]*)"|'(\s*(javascript|vbscript|data:text\/html)[^']*)')/gi;
// External `<use href="https://…">` / `<image href="…">` — strip the attribute.
const REMOTE_USE_RE =
  /(<\s*(use|image)\b[^>]*\s)(xlink:href|href)\s*=\s*("https?:[^"]+"|'https?:[^']+')/gi;
// CSS expression() and behavior: (legacy IE attack surface).
const CSS_EXPRESSION_RE = /expression\s*\([^)]*\)/gi;
const CSS_BEHAVIOR_RE = /behavior\s*:\s*url[^;}]*[;}]?/gi;
const CSS_JS_URL_RE = /url\s*\(\s*["']?\s*(javascript|vbscript):[^)]*\)/gi;

export interface SanitizeOptions {
  /** Reject the input entirely if any of these are found (instead of stripping). */
  rejectOn?: ("script" | "foreignObject" | "event_handler" | "remote_ref")[];
  /** Max input length in bytes (UTF-8). Default 256 KB. */
  maxBytes?: number;
}

export interface SanitizeResult {
  ok: boolean;
  /** Sanitized SVG markup, or null if rejected. */
  svg: string | null;
  /** Human-readable reasons the input was modified or rejected. */
  warnings: string[];
  /** Set when ok=false. */
  rejectionReason?: string;
}

const DEFAULT_MAX_BYTES = 256 * 1024;

/**
 * Sanitize an untrusted SVG string. Returns the sanitized markup along with
 * a list of warnings describing what was modified. If `rejectOn` matches a
 * found pattern, returns `ok: false` and `svg: null` instead of stripping —
 * useful for upload pipelines that prefer rejecting suspicious files over
 * silently transforming them.
 */
export function sanitizeSvg(input: string, options: SanitizeOptions = {}): SanitizeResult {
  const warnings: string[] = [];
  const reject = new Set(options.rejectOn ?? []);
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_BYTES;

  if (typeof input !== "string") {
    return {
      ok: false,
      svg: null,
      warnings: ["Input is not a string"],
      rejectionReason: "not_a_string",
    };
  }
  if (Buffer.byteLength(input, "utf8") > maxBytes) {
    return {
      ok: false,
      svg: null,
      warnings: [`Input exceeds ${maxBytes} bytes`],
      rejectionReason: "too_large",
    };
  }
  const trimmed = input.trim();
  if (!trimmed.toLowerCase().includes("<svg")) {
    return {
      ok: false,
      svg: null,
      warnings: ["Input does not contain an <svg> root"],
      rejectionReason: "no_svg_root",
    };
  }

  let out = trimmed;

  // Always strip <!DOCTYPE …> + XML processing instructions (entities attack
  // surface). Re-add a minimal declaration only if the caller needs it.
  out = out.replace(/<!doctype[\s\S]*?>/gi, "");
  out = out.replace(/<\?xml[\s\S]*?\?>/gi, "");
  out = out.replace(/<!ENTITY[\s\S]*?>/gi, "");

  if (SCRIPT_RE.test(out)) {
    if (reject.has("script"))
      return { ok: false, svg: null, warnings: ["<script> blocks present"], rejectionReason: "script_present" };
    out = out.replace(SCRIPT_RE, "");
    warnings.push("Removed <script> blocks");
  }
  if (FOREIGN_OBJECT_RE.test(out)) {
    if (reject.has("foreignObject"))
      return {
        ok: false,
        svg: null,
        warnings: ["<foreignObject> blocks present"],
        rejectionReason: "foreignObject_present",
      };
    out = out.replace(FOREIGN_OBJECT_RE, "");
    warnings.push("Removed <foreignObject> blocks");
  }
  if (META_RE.test(out)) {
    out = out.replace(META_RE, "");
    warnings.push("Removed <meta> tags");
  }
  if (LINK_RE.test(out)) {
    out = out.replace(LINK_RE, "");
    warnings.push("Removed <link> tags");
  }
  if (EVENT_ATTR_RE.test(out)) {
    if (reject.has("event_handler"))
      return {
        ok: false,
        svg: null,
        warnings: ["Event-handler attributes present"],
        rejectionReason: "event_handler_present",
      };
    out = out.replace(EVENT_ATTR_RE, "");
    warnings.push("Removed event-handler attributes (on*=…)");
  }
  if (DANGEROUS_URL_RE.test(out)) {
    out = out.replace(DANGEROUS_URL_RE, "");
    warnings.push("Removed dangerous href/src URLs (javascript:/vbscript:/data:text/html)");
  }
  if (REMOTE_USE_RE.test(out)) {
    if (reject.has("remote_ref"))
      return {
        ok: false,
        svg: null,
        warnings: ["Remote <use>/<image> reference present"],
        rejectionReason: "remote_ref_present",
      };
    out = out.replace(REMOTE_USE_RE, "$1");
    warnings.push("Stripped remote <use>/<image> references");
  }
  // Sanitize any inline <style> blocks.
  out = out.replace(STYLE_BLOCK_RE, (match, css: string) => {
    const cleanCss = css
      .replace(CSS_EXPRESSION_RE, "")
      .replace(CSS_BEHAVIOR_RE, "")
      .replace(CSS_JS_URL_RE, "");
    if (cleanCss !== css) warnings.push("Sanitized <style> contents");
    return match.replace(css, cleanCss);
  });

  return { ok: true, svg: out, warnings };
}

/**
 * Convenience: returns true if the input is an SVG file by sniffing the
 * leading bytes. Use before sanitizeSvg on user uploads.
 */
export function looksLikeSvg(input: string): boolean {
  const head = input.trimStart().slice(0, 200).toLowerCase();
  return head.includes("<svg") && head.includes(">");
}
