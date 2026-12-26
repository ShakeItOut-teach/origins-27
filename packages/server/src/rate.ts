/**
 * La limite de débit (règle B-08) : avant tout autre travail, le serveur prend un jeton dans la
 * base pour ce joueur et ce chemin. La base compte (`prendre_jeton`), pas la mémoire d'une
 * instance : plusieurs instances partagent le même compte. Les chiffres viennent de `data`.
 */
import { RATE_LIMITS } from "@o27/data";
import type { ServerRoute } from "@o27/data";
import type { DbClient } from "./db";
import { DbFailure, isRecord, unreadable } from "./db";

export type TokenOutcome =
  | { readonly kind: "pass" }
  | { readonly kind: "tooMany" }
  | { readonly kind: "unknownPlayer" }
  | { readonly kind: "failed"; readonly error: unknown };

const FOREIGN_KEY_VIOLATION = "23503";
const NOT_AN_IDENTIFIER = "22P02";

function namesNoAccount(error: unknown): boolean {
  if (!isRecord(error)) return false;
  return error.code === FOREIGN_KEY_VIOLATION || error.code === NOT_AN_IDENTIFIER;
}

export async function takeToken(
  db: DbClient,
  playerId: string,
  route: ServerRoute,
  now: number,
): Promise<TokenOutcome> {
  const { max, windowSeconds } = RATE_LIMITS[route];
  const { data, error } = await db.rpc("prendre_jeton", {
    p_joueur: playerId,
    p_chemin: route,
    p_max: max,
    p_fenetre_ms: windowSeconds * 1000,
    p_maintenant: now,
  });
  if (namesNoAccount(error)) return { kind: "unknownPlayer" };
  if (error !== null) return { kind: "failed", error: new DbFailure(error) };
  if (typeof data !== "boolean") return { kind: "failed", error: unreadable("prendre_jeton") };
  return data ? { kind: "pass" } : { kind: "tooMany" };
}
