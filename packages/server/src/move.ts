/**
 * Le déménagement vers la nouvelle adresse du jeu (ADR 0132) : `POST …/demenagement`.
 *   { donner: <jeton de renouvellement> } l'ancienne adresse confie sa session et reçoit un
 *                                          code à usage unique, valable quelques minutes ;
 *   { prendre: <code> }                    la nouvelle adresse l'échange contre la session ;
 *   { reprendre: <code> }                  l'ancienne adresse, revenue, apprend ce qu'il est
 *                                          devenu, et reprend la main s'il n'a jamais été pris.
 * Le code n'est jamais gardé : la base n'a que son empreinte (SHA-256) et la session chiffrée
 * par lui (AES-GCM). Le calcul est celui de la plateforme (`crypto.subtle`), branché par la
 * fonction Supabase. Ni le code ni la session n'entrent dans le journal (règle B-16).
 */
import { isRecord, mustCall, unreadable } from "./db";
import type { DbClient } from "./db";
import { json, serverError, STATUS } from "./http";
import type { GameResponse } from "./http";
import { fromB64url, toB64url, utf8 } from "./push";

/** Combien de temps un code vaut : le temps d'un changement de page, avec de la marge. */
export const MOVE_CODE_MS = 5 * 60_000;
const CODE_BYTES = 32;
const IV_BYTES = 12;
const CODE_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const TOKEN_PATTERN = /^[A-Za-z0-9_.-]{1,1000}$/;

/** Une clé de `crypto.subtle`, que ce fichier ne fait que passer d'un appel à l'autre. */
type MoveKey = unknown;

/** Ce dont le déménagement a besoin de `crypto.subtle`, et des octets tirés au hasard. */
export interface MoveCrypto {
  readonly subtle: {
    importKey(
      format: "raw",
      keyData: Uint8Array,
      algorithm: string,
      extractable: boolean,
      keyUsages: readonly string[],
    ): Promise<MoveKey>;
    encrypt(
      algorithm: Readonly<Record<string, unknown>>,
      key: MoveKey,
      data: Uint8Array,
    ): Promise<ArrayBuffer>;
    decrypt(
      algorithm: Readonly<Record<string, unknown>>,
      key: MoveKey,
      data: Uint8Array,
    ): Promise<ArrayBuffer>;
    digest(algorithm: string, data: Uint8Array): Promise<ArrayBuffer>;
  };
  /** `length` octets tirés au hasard (`crypto.getRandomValues`). */
  readonly random: (length: number) => Uint8Array;
}

export interface MoveDeps {
  readonly db: DbClient;
  readonly clock: () => number;
  readonly log: (error: unknown) => void;
  /** Sans lui, aucun déménagement : le chemin répond une panne. */
  readonly move?: MoveCrypto | undefined;
}

/** Le joueur qui demande, et le jeton de sa requête (la session confiée en fait partie). */
export interface MoveCaller {
  readonly playerId: string;
  readonly access: string;
}

export type MoveRequest =
  | { readonly action: "give"; readonly refresh: string }
  | { readonly action: "take"; readonly code: string }
  | { readonly action: "keep"; readonly code: string };

/** Le corps attendu : un seul champ connu, de la bonne forme ; sinon `null` (règle B-02). */
export function readMoveRequest(body: unknown): MoveRequest | null {
  if (!isRecord(body)) return null;
  const keys = Object.keys(body);
  if (keys.length !== 1) return null;
  const value = body[keys[0] ?? ""];
  if (typeof value !== "string") return null;
  if (keys[0] === "donner" && TOKEN_PATTERN.test(value)) return { action: "give", refresh: value };
  if (!CODE_PATTERN.test(value)) return null;
  if (keys[0] === "prendre") return { action: "take", code: value };
  if (keys[0] === "reprendre") return { action: "keep", code: value };
  return null;
}

function hex(bytes: ArrayBuffer): string {
  return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** L'empreinte d'un code : ce que la base garde à sa place. */
async function printOf(crypto: MoveCrypto, code: string): Promise<string> {
  return hex(await crypto.subtle.digest("SHA-256", utf8(code)));
}

function keyOf(crypto: MoveCrypto, code: string, usage: "encrypt" | "decrypt") {
  return crypto.subtle.importKey("raw", fromB64url(code) ?? new Uint8Array(), "AES-GCM", false, [
    usage,
  ]);
}

/** La session chiffrée par le code : le vecteur d'abord, puis le texte chiffré, en base64url. */
async function seal(crypto: MoveCrypto, code: string, text: string): Promise<string> {
  const iv = crypto.random(IV_BYTES);
  const key = await keyOf(crypto, code, "encrypt");
  const sealed = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, utf8(text)),
  );
  const out = new Uint8Array(IV_BYTES + sealed.length);
  out.set(iv);
  out.set(sealed, IV_BYTES);
  return toB64url(out);
}

async function unseal(crypto: MoveCrypto, code: string, secret: string): Promise<string> {
  const bytes = fromB64url(secret);
  if (bytes === null || bytes.length <= IV_BYTES) throw unreadable("demenagement");
  const key = await keyOf(crypto, code, "decrypt");
  const iv = bytes.slice(0, IV_BYTES);
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, bytes.slice(IV_BYTES));
  // La session confiée n'a que des caractères ASCII (jetons en base64url) : un octet au-delà
  // dit un secret abîmé.
  const chars = new Uint8Array(plain);
  if (chars.some((byte) => byte > 127)) throw unreadable("demenagement");
  return String.fromCharCode(...chars);
}

/** La session rendue par le déchiffrement : deux jetons, ou une panne. */
function readSession(text: string): { readonly access: string; readonly refresh: string } {
  const value: unknown = JSON.parse(text);
  if (!isRecord(value) || typeof value.access !== "string" || typeof value.refresh !== "string") {
    throw unreadable("demenagement");
  }
  return { access: value.access, refresh: value.refresh };
}

async function give(deps: MoveDeps, crypto: MoveCrypto, caller: MoveCaller, refresh: string) {
  const code = toB64url(crypto.random(CODE_BYTES));
  const session = JSON.stringify({ access: caller.access, refresh });
  await mustCall(deps.db, "donner_demenagement", {
    p_joueur: caller.playerId,
    p_empreinte: await printOf(crypto, code),
    p_secret: await seal(crypto, code, session),
    p_maintenant: deps.clock(),
    p_duree_ms: MOVE_CODE_MS,
  });
  return json(STATUS.done, { code });
}

/** Ce que la base répond à `prendre_demenagement`, en mots du client. */
const TAKE_STATUS: Readonly<Record<string, string>> = {
  meme: "same",
  deja: "gone",
  inconnu: "unknown",
  annule: "cancelled",
  expire: "expired",
  conflit: "conflict",
};

async function take(deps: MoveDeps, crypto: MoveCrypto, caller: MoveCaller, code: string) {
  const reply = await mustCall(deps.db, "prendre_demenagement", {
    p_empreinte: await printOf(crypto, code),
    p_joueur: caller.playerId,
    p_maintenant: deps.clock(),
  });
  if (!isRecord(reply) || typeof reply.etat !== "string") throw unreadable("prendre_demenagement");
  if (reply.etat === "parti" && typeof reply.secret === "string") {
    const session = readSession(await unseal(crypto, code, reply.secret));
    return json(STATUS.done, { status: "moved", session });
  }
  const status = TAKE_STATUS[reply.etat];
  if (status === undefined) throw unreadable("prendre_demenagement");
  return json(STATUS.done, { status });
}

/** Ce que la base répond à `reprendre_demenagement`, en mots du client. */
const KEEP_STATUS: Readonly<Record<string, string>> = {
  parti: "gone",
  attente: "waiting",
  garde: "kept",
  inconnu: "unknown",
};

async function keep(deps: MoveDeps, crypto: MoveCrypto, caller: MoveCaller, code: string) {
  const reply = await mustCall(deps.db, "reprendre_demenagement", {
    p_empreinte: await printOf(crypto, code),
    p_joueur: caller.playerId,
    p_maintenant: deps.clock(),
  });
  const status = typeof reply === "string" ? KEEP_STATUS[reply] : undefined;
  if (status === undefined) throw unreadable("reprendre_demenagement");
  return json(STATUS.done, { status });
}

/** POST …/demenagement. Une panne est journalisée et répond 500, sans rien dire de plus. */
export async function handleMove(
  deps: MoveDeps,
  caller: MoveCaller,
  body: unknown,
): Promise<GameResponse> {
  const request = readMoveRequest(body);
  if (request === null) return json(STATUS.invalid, { status: "invalid" });
  const crypto = deps.move;
  if (crypto === undefined) return serverError();
  try {
    if (request.action === "give") return await give(deps, crypto, caller, request.refresh);
    if (request.action === "take") return await take(deps, crypto, caller, request.code);
    return await keep(deps, crypto, caller, request.code);
  } catch (error) {
    deps.log(error);
    return serverError();
  }
}
