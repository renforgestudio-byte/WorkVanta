import "server-only";

/** State token format: base64url-encoded JSON { ws, n }. */
export function encodeState(workspaceId: string): string {
  return Buffer.from(
    JSON.stringify({ ws: workspaceId, n: Date.now() })
  ).toString("base64url");
}

export function decodeState(token: string): { ws: string; n: number } | null {
  try {
    return JSON.parse(Buffer.from(token, "base64url").toString("utf-8"));
  } catch {
    return null;
  }
}
