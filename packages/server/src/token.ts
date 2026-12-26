import { isRecord } from "./db";
import { fromB64url } from "./push";

const LONGEST_TOKEN = 8192;
const IDENTIFIER = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

function claimsOf(payload: string): unknown {
  const bytes = fromB64url(payload);
  if (bytes === null) return null;
  try {
    return JSON.parse(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""));
  } catch {
    return null;
  }
}

export function claimedPlayer(token: string): string | null {
  const parts = token.length > LONGEST_TOKEN ? [] : token.split(".");
  const [, payload] = parts;
  if (parts.length !== 3 || payload === undefined) return null;
  const claims = claimsOf(payload);
  const subject = isRecord(claims) ? claims.sub : null;
  return typeof subject === "string" && IDENTIFIER.test(subject) ? subject : null;
}
