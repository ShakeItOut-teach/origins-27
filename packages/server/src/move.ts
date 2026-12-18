/**
 * Le déménagement vers la nouvelle adresse du jeu (ADR 0132) : `POST …/demenagement`.
 *   { donner: <jeton de renouvellement>, appareil: <empreinte> }
 *       l'ancienne adresse confie sa session et reçoit un code à usage unique, valable quelques
 *       minutes, que seul l'appareil dont le secret a cette empreinte pourra prendre ;
 *   { prendre: <code>, preuve: <secret de l'appareil> }
 *       la nouvelle adresse l'échange contre la session ; une réponse perdue se redemande ;
 *   { reprendre: <code> }
 *       l'ancienne adresse, revenue, apprend ce qu'il est devenu, et reprend la main s'il n'a
 *       jamais été pris.
 * Le secret de l'appareil est tiré par la nouvelle adresse, qui le garde : un code fabriqué
 * avec la session d'un autre et glissé dans un lien ne fait adopter sa partie à personne.
 * Ni le code ni le secret ne sont gardés : la base n'a que leurs empreintes (SHA-256) et la
 * session chiffrée par le code (AES-GCM). Le calcul est celui de la plateforme
 * (`crypto.subtle`), branché par la fonction Supabase. Ni code, ni secret, ni session n'entrent
 * dans le journal (règle B-16).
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
  | { readonly action: "give"; readonly refresh: string; readonly device: string }
  | { readonly action: "take"; readonly code: string; readonly proof: string }
  | { readonly action: "keep"; readonly code: string };

/** Les champs du corps, s'ils sont exactement `names` et tous des textes de la bonne forme. */
function fields(
  body: Readonly<Record<string, unknown>>,
  shape: Readonly<Record<string, RegExp>>,
): Readonly<Record<string, string>> | null {
  const names = Object.keys(shape);
  if (Object.keys(body).length !== names.length) return null;
  const out: Record<string, string> = {};
  for (const name of names) {
    const value = body[name];
    if (typeof value !== "string" || shape[name]?.test(value) !== true) return null;
    out[name] = value;
  }
  return out;
}

/** Le corps attendu : une des trois formes, champ pour champ ; sinon `null` (règle B-02). */
export function readMoveRequest(body: unknown): MoveRequest | null {
  if (!isRecord(body)) return null;
  const give = fields(body, { donner: TOKEN_PATTERN, appareil: CODE_PATTERN });
  if (give?.donner !== undefined && give.appareil !== undefined) {
    return { action: "give", refresh: give.donner, device: give.appareil };
  }
  const take = fields(body, { prendre: CODE_PATTERN, preuve: CODE_PATTERN });
  if (take?.prendre !== undefined && take.preuve !== undefined) {
    return { action: "take", code: take.prendre, proof: take.preuve };
  }
  const keep = fields(body, { reprendre: CODE_PATTERN });
  return keep?.reprendre === undefined ? null : { action: "keep", code: keep.reprendre };
}

function hex(bytes: ArrayBuffer): string {
  return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** L'empreinte d'un code : ce que la base garde à sa place. */
async function printOf(crypto: MoveCrypto, code: string): Promise<string> {
  return hex(await crypto.subtle.digest("SHA-256", utf8(code)));
}

/** L'empreinte du secret d'un appareil, comme la nouvelle adresse la donne (`newAddress.ts`). */
async function devicePrintOf(crypto: MoveCrypto, proof: string): Promise<string> {
  return toB64url(new Uint8Array(await crypto.subtle.digest("SHA-256", utf8(proof))));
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

type Give = Extract<MoveRequest, { action: "give" }>;
type Take = Extract<MoveRequest, { action: "take" }>;

async function give(deps: MoveDeps, crypto: MoveCrypto, caller: MoveCaller, request: Give) {
  const code = toB64url(crypto.random(CODE_BYTES));
  const session = JSON.stringify({ access: caller.access, refresh: request.refresh });
  await mustCall(deps.db, "donner_demenagement", {
    p_joueur: caller.playerId,
    p_empreinte: await printOf(crypto, code),
    p_appareil: request.device,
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

async function take(deps: MoveDeps, crypto: MoveCrypto, caller: MoveCaller, request: Take) {
  const { code } = request;
  const reply = await mustCall(deps.db, "prendre_demenagement", {
    p_empreinte: await printOf(crypto, code),
    p_appareil: await devicePrintOf(crypto, request.proof),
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
    if (request.action === "give") return await give(deps, crypto, caller, request);
    if (request.action === "take") return await take(deps, crypto, caller, request);
    return await keep(deps, crypto, caller, request.code);
  } catch (error) {
    deps.log(error);
    return serverError();
  }
}
