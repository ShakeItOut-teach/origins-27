import { toB64url } from "./newAddress";
import type { PassageKeys } from "./passageRecord";
import { readSession } from "./session";
import type { Session } from "./session";

export type PassageCrypto = Pick<Crypto, "subtle" | "getRandomValues">;

const P256 = { name: "ECDH", namedCurve: "P-256" } as const;
const SALT_BYTES = 16;
const RECORD_BYTES = 4;

type Bytes = Uint8Array<ArrayBuffer>;

function bytesOf(text: string): Bytes {
  const plain = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(plain, (char) => char.charCodeAt(0));
}

const encoded = (text: string): Bytes => new Uint8Array(new TextEncoder().encode(text));

function joined(...parts: readonly Bytes[]): Bytes {
  return Uint8Array.from(parts.flatMap((part) => Array.from(part)));
}

const publicBytes = ({ x, y }: PassageKeys): Bytes =>
  joined(Uint8Array.of(4), bytesOf(x), bytesOf(y));

export const publicKeyOf = (keys: PassageKeys): string => toB64url(publicBytes(keys));

export async function newKeys(crypto: PassageCrypto): Promise<PassageKeys> {
  const pair = await crypto.subtle.generateKey(P256, true, ["deriveBits"]);
  const { x, y, d } = await crypto.subtle.exportKey("jwk", pair.privateKey);
  if (x === undefined || y === undefined || d === undefined) throw new Error("clé illisible");
  const salt = toB64url(crypto.getRandomValues(new Uint8Array(SALT_BYTES)));
  return { x, y, d, salt };
}

export async function printOf(crypto: PassageCrypto, secret: string): Promise<string> {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", encoded(secret)));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export const newSecret = (crypto: PassageCrypto): string =>
  toB64url(crypto.getRandomValues(new Uint8Array(32)));

async function drawn(
  subtle: SubtleCrypto,
  from: { readonly secret: Bytes; readonly salt: Bytes; readonly info: Bytes },
  length: number,
): Promise<Bytes> {
  const { secret, salt, info } = from;
  const key = await subtle.importKey("raw", secret, "HKDF", false, ["deriveBits"]);
  const how = { name: "HKDF", hash: "SHA-256", salt, info };
  return new Uint8Array(await subtle.deriveBits(how, key, length * 8));
}

export async function readSealed(
  { subtle }: PassageCrypto,
  keys: PassageKeys,
  sealed: string,
): Promise<string> {
  const body = bytesOf(sealed);
  const salt = body.slice(0, SALT_BYTES);
  const from = SALT_BYTES + RECORD_BYTES + 1;
  const until = from + (body[from - 1] ?? 0);
  const sender = body.slice(from, until);
  const { x, y, d } = keys;
  const own = await subtle.importKey("jwk", { kty: "EC", crv: "P-256", x, y, d }, P256, false, [
    "deriveBits",
  ]);
  const other = await subtle.importKey("raw", sender, P256, false, []);
  const shared = new Uint8Array(await subtle.deriveBits({ name: "ECDH", public: other }, own, 256));
  const info = joined(encoded("WebPush: info\0"), publicBytes(keys), sender);
  const secret = await drawn(subtle, { secret: shared, salt: bytesOf(keys.salt), info }, 32);
  const label = (name: string) => ({ secret, salt, info: encoded(`Content-Encoding: ${name}\0`) });
  const key = await subtle.importKey(
    "raw",
    await drawn(subtle, label("aes128gcm"), 16),
    "AES-GCM",
    false,
    ["decrypt"],
  );
  const iv = await drawn(subtle, label("nonce"), 12);
  const plain = new Uint8Array(
    await subtle.decrypt({ name: "AES-GCM", iv }, key, body.slice(until)),
  );
  return new TextDecoder().decode(plain.slice(0, plain.lastIndexOf(2)));
}

export async function unseal(
  crypto: PassageCrypto,
  keys: PassageKeys,
  sealed: string,
): Promise<Session> {
  const session = readSession(JSON.parse(await readSealed(crypto, keys, sealed)));
  if (session === null) throw new Error("session illisible");
  return session;
}
