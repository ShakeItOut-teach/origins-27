/**
 * La sanction qu'un joueur voit à sa connexion (tâche R-142d ; spécification R-142, partie 7) :
 * jointe à la réponse de `/etat` tant qu'il n'a pas touché « J'ai compris », puis rangée par le
 * chemin `sanction`.
 *
 *   { vue: id }  → « J'ai compris » : cette sanction, la sienne seulement, est vue
 *
 * Seul l'avertissement existe encore. Rejouer « J'ai compris » ne change rien.
 */
import { SanctionNoticeSchema } from "@o27/data";
import type { SanctionNotice } from "@o27/data";
import { isRecord } from "./db";
import type { DbClient } from "./db";
import { json, serverError, STATUS } from "./http";
import type { GameResponse } from "./http";

export interface SanctionDeps {
  readonly db: DbClient;
  readonly log: (error: unknown) => void;
}

/**
 * La sanction pas encore vue du joueur, cette saison ; `null` s'il n'y en a pas. Une panne de la
 * base est journalisée et ne coûte pas la visite : la fenêtre reviendra à la visite suivante,
 * puisque la sanction reste « pas encore vue ».
 */
export async function pendingSanction(
  deps: SanctionDeps,
  playerId: string,
  seasonId: number,
): Promise<SanctionNotice | null> {
  try {
    const { data, error } = await deps.db.rpc("sanction_a_voir", {
      p_joueur: playerId,
      p_saison: seasonId,
    });
    if (error !== null) {
      deps.log(error);
      return null;
    }
    if (data === null) return null;
    const notice = SanctionNoticeSchema.safeParse(data);
    if (!notice.success) deps.log(new Error("sanction_a_voir : réponse illisible"));
    return notice.success ? notice.data : null;
  } catch (error) {
    deps.log(error);
    return null;
  }
}

/** « J'ai compris » : `200 { vue }`, vrai si la sanction vient d'être rangée. */
export async function handleSanction(
  deps: SanctionDeps,
  playerId: string,
  body: unknown,
): Promise<GameResponse> {
  const id = isRecord(body) && Object.keys(body).length === 1 ? body.vue : undefined;
  if (typeof id !== "number" || !Number.isSafeInteger(id) || id < 1) {
    return json(STATUS.invalid, { status: "invalid" });
  }
  const { data, error } = await deps.db.rpc("voir_sanction", {
    p_joueur: playerId,
    p_sanction: id,
  });
  if (error !== null) {
    deps.log(error);
    return serverError();
  }
  return json(200, { vue: data === true });
}
