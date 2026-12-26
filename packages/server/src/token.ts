import { isRecord } from "./db";
import { fromB64url } from "./push";

const LONGEST_TOKEN = 8192;
const LONGEST_SUBJECT = 64;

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
  if (typeof subject !== "string" || subject === "" || subject.length > LONGEST_SUBJECT) {
    return null;
  }
  return subject;
}
