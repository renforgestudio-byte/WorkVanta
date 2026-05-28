import "server-only";
import crypto from "node:crypto";
import { env } from "@/lib/env";

/**
 * AES-256-GCM envelope encryption for workspace-supplied API keys (BYOK).
 *
 * The envelope key (`WORKSPACE_AI_KEY_ENC` in env) is a 32-byte secret encoded
 * as base64. Each ciphertext is independent: it carries its own 12-byte IV
 * and 16-byte auth tag prepended to the encrypted payload.
 *
 * Storage format (base64-encoded): IV(12) || authTag(16) || ciphertext(N)
 *
 * The database column `workspace_ai_provider_settings.api_key_encrypted`
 * holds the base64 string. The DB never sees plaintext.
 */

const ALGORITHM = "aes-256-gcm";
const IV_BYTES = 12;
const TAG_BYTES = 16;
const KEY_BYTES = 32;

class EncryptionConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EncryptionConfigError";
  }
}

function loadEnvelopeKey(): Buffer {
  const raw = env.workspaceAiKeyEnc;
  if (!raw) {
    throw new EncryptionConfigError(
      "WORKSPACE_AI_KEY_ENC is not set. Generate one with `openssl rand -base64 32` and add it to .env.local before configuring AI providers."
    );
  }
  let key: Buffer;
  try {
    key = Buffer.from(raw, "base64");
  } catch {
    throw new EncryptionConfigError(
      "WORKSPACE_AI_KEY_ENC must be base64-encoded."
    );
  }
  if (key.length !== KEY_BYTES) {
    throw new EncryptionConfigError(
      `WORKSPACE_AI_KEY_ENC must decode to exactly ${KEY_BYTES} bytes (got ${key.length}). Re-generate with \`openssl rand -base64 32\`.`
    );
  }
  return key;
}

export function encryptApiKey(plaintext: string): string {
  if (!plaintext) throw new Error("encryptApiKey: plaintext is empty.");
  const key = loadEnvelopeKey();
  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const ciphertext = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  return Buffer.concat([iv, authTag, ciphertext]).toString("base64");
}

export function decryptApiKey(encoded: string): string {
  if (!encoded) throw new Error("decryptApiKey: ciphertext is empty.");
  const key = loadEnvelopeKey();
  const buf = Buffer.from(encoded, "base64");
  if (buf.length < IV_BYTES + TAG_BYTES + 1) {
    throw new Error("decryptApiKey: ciphertext is malformed (too short).");
  }
  const iv = buf.subarray(0, IV_BYTES);
  const authTag = buf.subarray(IV_BYTES, IV_BYTES + TAG_BYTES);
  const ciphertext = buf.subarray(IV_BYTES + TAG_BYTES);
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);
  const plaintext = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);
  return plaintext.toString("utf8");
}

/**
 * Return the last 4 characters of an API key for display purposes
 * (e.g. "sk-...abcd"). Safe to store in the DB — does not reveal the key.
 */
export function maskApiKey(plaintext: string): string {
  if (!plaintext) return "";
  if (plaintext.length <= 4) return "****";
  return plaintext.slice(-4);
}
