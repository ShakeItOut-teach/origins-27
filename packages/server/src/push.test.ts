import { describe, expect, it } from "vitest";
import {
  encryptPush,
  fromB64url,
  newVapidJwk,
  originOf,
  toB64url,
  utf8,
  vapidAuthorization,
  vapidFromJwk,
} from "./push";
import { platformCrypto, platformSubtle } from "./push.fixture";

const crypto = platformCrypto;
const subtle = platformSubtle;

const bytes = (text: string): Uint8Array => {
  const found = fromB64url(text);
  if (found === null) throw new Error(`pas du base64url : ${text}`);
  return found;
};

/** L'exemple de la RFC 8291, annexe A : les mêmes entrées doivent donner les mêmes octets. */
const RFC = {
  plaintext: "V2hlbiBJIGdyb3cgdXAsIEkgd2FudCB0byBiZSBhIHdhdGVybWVsb24",
  asPrivate: "yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw",
  asPublic:
    "BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8",
  uaPublic:
    "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4",
  salt: "DGv6ra1nlYgDCS1FRnbzlw",
  auth: "BTBZMqHH6r4Tts7J_aSIgg",
  header:
    "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8",
  ciphertext: "8pfeW0KbunFT06SuDKoJH9Ql87S1QUrdirN6GcG7sFz1y1sqLgVi1VhjVkHsUoEsbI_0LpXMuGvnzQ",
};

describe("Web Push écrit à la main (QV-20, ADR 0083)", () => {
  it("base64url et UTF-8 : aller et retour, accents compris", () => {
    for (const length of [0, 1, 2, 3, 16, 65]) {
      const data = Uint8Array.from({ length }, (_, i) => (i * 37 + 11) % 256);
      expect(fromB64url(toB64url(data))).toEqual(data);
    }
    expect(toB64url(utf8("é’"))).toBe("w6nigJk");
    expect(fromB64url("pas du base64 !")).toBeNull();
    expect(fromB64url("A")).toBeNull();
  });

  it("chiffre l'exemple de la RFC 8291 octet pour octet", async () => {
    const asPublic = bytes(RFC.asPublic);
    const body = await encryptPush(
      crypto,
      { p256dh: RFC.uaPublic, auth: RFC.auth },
      bytes(RFC.plaintext),
      {
        serverJwk: {
          kty: "EC",
          crv: "P-256",
          d: RFC.asPrivate,
          x: toB64url(asPublic.slice(1, 33)),
          y: toB64url(asPublic.slice(33, 65)),
        },
        salt: bytes(RFC.salt),
      },
    );
    expect(body).not.toBeNull();
    expect(toB64url(body ?? new Uint8Array())).toBe(
      toB64url(Uint8Array.from([...bytes(RFC.header), ...bytes(RFC.ciphertext)])),
    );
  });

  it("chaque envoi a son sel et sa clé d'un instant ; des clés d'appareil mal formées : rien", async () => {
    const device = { p256dh: RFC.uaPublic, auth: RFC.auth };
    const one = await encryptPush(crypto, device, utf8("bonjour"));
    const two = await encryptPush(crypto, device, utf8("bonjour"));
    expect(one?.length).toBe(86 + 7 + 1 + 16);
    expect(toB64url(one ?? new Uint8Array())).not.toBe(toB64url(two ?? new Uint8Array()));
    expect(await encryptPush(crypto, { p256dh: "AAAA", auth: RFC.auth }, utf8("x"))).toBeNull();
    expect(await encryptPush(crypto, { p256dh: RFC.uaPublic, auth: "AAAA" }, utf8("x"))).toBeNull();
  });

  it("signe un jeton que la clé publique vérifie, pour un seul service d'envoi", async () => {
    const jwk = await newVapidJwk(crypto);
    expect(jwk).toMatch(
      /^\{"kty":"EC","crv":"P-256","d":"[\w-]{43}","x":"[\w-]{43}","y":"[\w-]{43}"\}$/,
    );
    const keys = await vapidFromJwk(crypto, jwk);
    if (keys === null) throw new Error("clé relue");
    expect(keys.publicRaw.length).toBe(65);
    const header = await vapidAuthorization(
      crypto,
      keys,
      "https://fcm.googleapis.com",
      "https://origins-27.pages.dev",
      1_800_000_000_000,
    );
    const found = /^vapid t=([\w-]+)\.([\w-]+)\.([\w-]+), k=([\w-]+)$/.exec(header);
    if (found === null) throw new Error(header);
    const [, head = "", claims = "", signature = "", key = ""] = found;
    expect(JSON.parse(String.fromCharCode(...bytes(claims)))).toEqual({
      aud: "https://fcm.googleapis.com",
      exp: 1_800_000_000,
      sub: "https://origins-27.pages.dev",
    });
    expect(key).toBe(toB64url(keys.publicRaw));
    const verifier = await crypto.subtle.importKey(
      "raw",
      keys.publicRaw,
      { name: "ECDSA", namedCurve: "P-256" },
      false,
      ["verify"],
    );
    const verify = Reflect.get(subtle, "verify") as (
      ...args: readonly unknown[]
    ) => Promise<boolean>;
    const ok = await verify.call(
      subtle,
      { name: "ECDSA", hash: "SHA-256" },
      verifier,
      bytes(signature),
      utf8(`${head}.${claims}`),
    );
    expect(ok).toBe(true);
  });

  it("une clé du coffre abîmée n'est pas relue", async () => {
    expect(await vapidFromJwk(crypto, "pas du JSON")).toBeNull();
    expect(await vapidFromJwk(crypto, '{"kty":"RSA"}')).toBeNull();
    expect(
      await vapidFromJwk(crypto, '{"kty":"EC","crv":"P-256","d":"x","x":"y","y":"z"}'),
    ).toBeNull();
  });

  it("le service d'envoi d'une adresse : https et le nom seulement", () => {
    expect(originOf("https://fcm.googleapis.com/fcm/send/abc")).toBe("https://fcm.googleapis.com");
    expect(originOf("http://fcm.googleapis.com/fcm/send/abc")).toBeNull();
  });
});
