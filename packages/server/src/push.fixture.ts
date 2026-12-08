/**
 * Pour les tests : le calcul de la plateforme (`crypto.subtle` et `crypto.getRandomValues`), le
 * même que celui que la fonction Supabase branche, et une vraie clé d'appareil.
 */
import type { PushCrypto } from "./push";

const platform: unknown = Reflect.get(globalThis, "crypto");
const subtle: unknown = Reflect.get(platform ?? {}, "subtle");
if (typeof subtle !== "object" || subtle === null) throw new Error("crypto.subtle manque");
const fill = Reflect.get(platform ?? {}, "getRandomValues") as (array: Uint8Array) => Uint8Array;

export const platformSubtle: object = subtle;

export const platformCrypto: PushCrypto = {
  subtle: subtle as PushCrypto["subtle"],
  random: (length) => fill.call(platform, new Uint8Array(length)),
};

/** La clé publique et le secret d'un appareil : ceux de l'exemple de la RFC 8291. */
export const DEVICE = {
  p256dh: "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4",
  auth: "BTBZMqHH6r4Tts7J_aSIgg",
} as const;
