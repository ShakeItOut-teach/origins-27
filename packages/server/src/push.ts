/**
 * Le protocole « Web Push » des navigateurs, écrit à la main (QV-20, ADR 0083) : aucune
 * bibliothèque. Deux morceaux :
 *   - le chiffrement du message pour un seul appareil (RFC 8291, « aes128gcm » de la RFC 8188) :
 *     le service d'envoi du navigateur ne lit rien ;
 *   - la signature du serveur (RFC 8292, « VAPID ») : le service d'envoi sait que le message
 *     vient bien du serveur qui a abonné l'appareil.
 * Le calcul est celui de la plateforme (`crypto.subtle`), branché par la fonction Supabase comme
 * pour la marque de l'adresse (`mark.ts`). Le test reprend l'exemple chiffré de la RFC 8291.
 */

/** Une clé de `crypto.subtle`, que ce fichier ne fait que passer d'un appel à l'autre. */
export type PushKey = unknown;

/** Ce dont les notifications ont besoin de `crypto.subtle`, et des octets tirés au hasard. */
export interface PushCrypto {
  readonly subtle: {
    importKey(
      format: "raw" | "jwk",
      keyData: Uint8Array | Readonly<Record<string, unknown>>,
      algorithm: Readonly<Record<string, unknown>>,
      extractable: boolean,
      keyUsages: readonly string[],
    ): Promise<PushKey>;
    generateKey(
      algorithm: Readonly<Record<string, unknown>>,
      extractable: boolean,
      keyUsages: readonly string[],
    ): Promise<unknown>;
    exportKey(format: "raw" | "jwk", key: PushKey): Promise<unknown>;
    deriveBits(
      algorithm: Readonly<Record<string, unknown>>,
      key: PushKey,
      length: number,
    ): Promise<ArrayBuffer>;
    sign(
      algorithm: Readonly<Record<string, unknown>>,
      key: PushKey,
      data: Uint8Array,
    ): Promise<ArrayBuffer>;
    encrypt(
      algorithm: Readonly<Record<string, unknown>>,
      key: PushKey,
      data: Uint8Array,
    ): Promise<ArrayBuffer>;
  };
  /** `length` octets tirés au hasard (`crypto.getRandomValues`). */
  readonly random: (length: number) => Uint8Array;
}

const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

/** Des octets en base64url, sans `=` (la forme des clés et des jetons du protocole). */
export function toB64url(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i] ?? 0;
    const b = bytes[i + 1] ?? 0;
    const c = bytes[i + 2] ?? 0;
    const chunk = (a << 16) | (b << 8) | c;
    const chars = Math.min(4, Math.ceil(((bytes.length - i) * 8) / 6));
    for (let j = 0; j < chars; j += 1) out += B64.charAt((chunk >> (18 - 6 * j)) & 63);
  }
  return out;
}

/** L'inverse ; `null` si le texte n'est pas du base64url. */
export function fromB64url(text: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]*$/.test(text) || text.length % 4 === 1) return null;
  const out = new Uint8Array(Math.floor((text.length * 6) / 8));
  let bits = 0;
  let value = 0;
  let at = 0;
  for (const char of text) {
    value = (value << 6) | B64.indexOf(char);
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[at] = (value >> bits) & 255;
      at += 1;
    }
  }
  return out;
}

/** Un texte en UTF-8 (les accents du français compris). */
export function utf8(text: string): Uint8Array {
  const out: number[] = [];
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    if (code < 0x80) out.push(code);
    else if (code < 0x800) out.push(0xc0 | (code >> 6), 0x80 | (code & 63));
    else if (code < 0x10000) {
      out.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 63), 0x80 | (code & 63));
    } else {
      out.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 63),
        0x80 | ((code >> 6) & 63),
        0x80 | (code & 63),
      );
    }
  }
  return Uint8Array.from(out);
}

function join(...parts: readonly Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

async function hmac(crypto: PushCrypto, key: Uint8Array, data: Uint8Array): Promise<Uint8Array> {
  const handle = await crypto.subtle.importKey(
    "raw",
    key,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return new Uint8Array(await crypto.subtle.sign({ name: "HMAC" }, handle, data));
}

const P256 = { name: "ECDH", namedCurve: "P-256" } as const;
/** La taille d'un enregistrement chiffré ; le message tient toujours dans un seul. */
const RECORD_SIZE = 4096;

/** La clé publique d'un appareil (65 octets) et son secret (16 octets), en base64url. */
export interface DeviceKeys {
  readonly p256dh: string;
  readonly auth: string;
}

/** Pour le test seulement : la clé du serveur et le sel, à la place de ceux tirés au hasard. */
export interface FixedEncryption {
  readonly serverJwk: Readonly<Record<string, string>>;
  readonly salt: Uint8Array;
}

/**
 * Le corps chiffré pour un appareil (RFC 8291, partie 3 ; RFC 8188) : l'en-tête (sel, taille,
 * clé publique d'un instant du serveur), puis le message suivi de l'octet 2, chiffré en
 * AES-128-GCM. `null` si les clés de l'appareil n'ont pas la bonne taille.
 */
export async function encryptPush(
  crypto: PushCrypto,
  device: DeviceKeys,
  message: Uint8Array,
  fixed?: FixedEncryption,
): Promise<Uint8Array | null> {
  const uaPublic = fromB64url(device.p256dh);
  const authSecret = fromB64url(device.auth);
  if (uaPublic?.length !== 65 || authSecret?.length !== 16) return null;
  const uaKey = await crypto.subtle.importKey("raw", uaPublic, P256, false, []);
  let asPrivate: PushKey;
  let asPublic: Uint8Array;
  if (fixed === undefined) {
    const pair = (await crypto.subtle.generateKey(P256, true, ["deriveBits"])) as {
      readonly privateKey: PushKey;
      readonly publicKey: PushKey;
    };
    asPrivate = pair.privateKey;
    asPublic = new Uint8Array(
      (await crypto.subtle.exportKey("raw", pair.publicKey)) as ArrayBuffer,
    );
  } else {
    asPrivate = await crypto.subtle.importKey("jwk", fixed.serverJwk, P256, false, ["deriveBits"]);
    asPublic = join(
      Uint8Array.of(4),
      fromB64url(fixed.serverJwk.x ?? "") ?? new Uint8Array(),
      fromB64url(fixed.serverJwk.y ?? "") ?? new Uint8Array(),
    );
  }
  const salt = fixed?.salt ?? crypto.random(16);
  const ecdh = new Uint8Array(
    await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, asPrivate, 256),
  );
  // RFC 8291, partie 3.4 : le secret partagé, mêlé au secret de l'appareil, puis au sel.
  const prkKey = await hmac(crypto, authSecret, ecdh);
  const keyInfo = join(utf8("WebPush: info"), Uint8Array.of(0), uaPublic, asPublic);
  const ikm = await hmac(crypto, prkKey, join(keyInfo, Uint8Array.of(1)));
  const prk = await hmac(crypto, salt, ikm);
  const cek = (
    await hmac(crypto, prk, join(utf8("Content-Encoding: aes128gcm"), Uint8Array.of(0, 1)))
  ).slice(0, 16);
  const nonce = (
    await hmac(crypto, prk, join(utf8("Content-Encoding: nonce"), Uint8Array.of(0, 1)))
  ).slice(0, 12);
  const aes = await crypto.subtle.importKey("raw", cek, { name: "AES-GCM" }, false, ["encrypt"]);
  const sealed = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: "AES-GCM", iv: nonce },
      aes,
      join(message, Uint8Array.of(2)),
    ),
  );
  const size = Uint8Array.of(
    (RECORD_SIZE >>> 24) & 255,
    (RECORD_SIZE >>> 16) & 255,
    (RECORD_SIZE >>> 8) & 255,
    RECORD_SIZE & 255,
  );
  return join(salt, size, Uint8Array.of(asPublic.length), asPublic, sealed);
}

/** La paire de clés du serveur : la clé privée pour signer, la clé publique (65 octets). */
export interface VapidKeys {
  readonly privateKey: PushKey;
  readonly publicRaw: Uint8Array;
}

const ECDSA = { name: "ECDSA", namedCurve: "P-256" } as const;

/** Une paire de clés neuve, en JSON (forme JWK), pour la garder dans le coffre de la base. */
export async function newVapidJwk(crypto: PushCrypto): Promise<string> {
  const pair = (await crypto.subtle.generateKey(ECDSA, true, ["sign", "verify"])) as {
    readonly privateKey: PushKey;
  };
  const jwk = (await crypto.subtle.exportKey("jwk", pair.privateKey)) as Record<string, unknown>;
  const { kty, crv, d, x, y } = jwk;
  return JSON.stringify({ kty, crv, d, x, y });
}

const B64URL_32 = /^[A-Za-z0-9_-]{43}$/;

/** La paire de clés relue depuis le coffre ; `null` si le texte n'en a pas la forme. */
export async function vapidFromJwk(crypto: PushCrypto, text: string): Promise<VapidKeys | null> {
  let jwk: unknown;
  try {
    jwk = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof jwk !== "object" || jwk === null) return null;
  const { kty, crv, d, x, y } = jwk as Record<string, unknown>;
  if (kty !== "EC" || crv !== "P-256") return null;
  if (typeof d !== "string" || typeof x !== "string" || typeof y !== "string") return null;
  if (![d, x, y].every((part) => B64URL_32.test(part))) return null;
  const privateKey = await crypto.subtle.importKey(
    "jwk",
    { kty, crv, d, x, y, ext: true },
    ECDSA,
    false,
    ["sign"],
  );
  const publicRaw = join(
    Uint8Array.of(4),
    fromB64url(x) ?? new Uint8Array(),
    fromB64url(y) ?? new Uint8Array(),
  );
  return { privateKey, publicRaw };
}

/** Le service d'envoi à qui l'on parle : `https://` et le nom, sans le chemin. */
export function originOf(endpoint: string): string | null {
  const found = /^(https:\/\/[a-z0-9.-]+)\//.exec(endpoint);
  return found?.[1] ?? null;
}

/**
 * L'en-tête `Authorization` d'un envoi (RFC 8292) : un jeton signé par le serveur, valable
 * `seconds` (12 heures au plus), pour ce service d'envoi seulement, et la clé publique.
 */
export async function vapidAuthorization(
  crypto: PushCrypto,
  keys: VapidKeys,
  audience: string,
  subject: string,
  expiresAt: number,
): Promise<string> {
  const head = toB64url(utf8(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const claims = toB64url(
    utf8(JSON.stringify({ aud: audience, exp: Math.floor(expiresAt / 1000), sub: subject })),
  );
  const unsigned = `${head}.${claims}`;
  const signature = new Uint8Array(
    await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, keys.privateKey, utf8(unsigned)),
  );
  return `vapid t=${unsigned}.${toB64url(signature)}, k=${toB64url(keys.publicRaw)}`;
}
