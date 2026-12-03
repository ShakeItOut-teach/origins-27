/**
 * L'onglet « Triche », pour un gardien seulement (tâche R-142c ; spécification R-142, partie 6) :
 * les signalements à regarder de la saison, et le bouton « Pas de triche ». La base dit qui est
 * gardien ; pour les autres, `403`, comme pour les statistiques.
 *
 *   {}                → lire
 *   { ecarter: id }   → écarter ce signalement (« Pas de triche »), puis lire
 *
 * Ni adresse ni marque ne sortent d'ici : le gardien voit les comptes, les pillages et le nombre
 * de marques de son propre compte pour le jour (contrôle de l'en-tête fabriqué, partie 13).
 */
import { DAY_MS } from "@o27/core";
import { CHEAT, CheatViewSchema, SEASON_DAYS } from "@o27/data";
import { dayOf } from "./community";
import { isRecord } from "./db";
import type { DbClient } from "./db";
import { json, serverError } from "./http";
import type { GameResponse } from "./http";
import { latestSeason } from "./season";

export interface CheatDeps {
  readonly db: DbClient;
  readonly clock: () => number;
  readonly log: (error: unknown) => void;
}

/** Ce que demande le gardien : lire, ou écarter un signalement ; `null` si le corps ne va pas. */
function requestOf(body: unknown): { readonly dismiss: number | null } | null {
  if (body === null || body === undefined) return { dismiss: null };
  if (!isRecord(body)) return null;
  const keys = Object.keys(body);
  if (keys.length === 0) return { dismiss: null };
  const id = body.ecarter;
  if (keys.length !== 1 || typeof id !== "number" || !Number.isSafeInteger(id) || id < 1) {
    return null;
  }
  return { dismiss: id };
}

export async function handleCheat(
  deps: CheatDeps,
  playerId: string,
  body: unknown,
): Promise<GameResponse> {
  const request = requestOf(body);
  if (request === null) return json(400, { error: "body" });

  if (request.dismiss !== null) {
    const { data, error } = await deps.db.rpc("ecarter_signalement", {
      p_joueur: playerId,
      p_signalement: request.dismiss,
    });
    if (error !== null) {
      deps.log(error);
      return serverError();
    }
    // Seul un gardien écarte.
    if (data === null) return json(403, { error: "gardien" });
  }

  const row = (await latestSeason(deps.db, "id", deps.clock())).data;
  const season = isRecord(row) ? row.id : null;
  const now = deps.clock();
  const { data, error } = await deps.db.rpc("lire_triche", {
    p_joueur: playerId,
    p_saison: season,
    p_aujourdhui: dayOf(now),
    // Un signalement part `reportDays` jours après la fin de sa saison.
    p_purger_avant: new Date(now - (SEASON_DAYS + CHEAT.reportDays) * DAY_MS).toISOString(),
  });
  if (error !== null) {
    deps.log(error);
    return serverError();
  }
  // Seul un gardien lit.
  if (data === null) return json(403, { error: "gardien" });
  const view = CheatViewSchema.safeParse(data);
  if (!view.success) {
    deps.log(new Error("lire_triche : réponse illisible"));
    return serverError();
  }
  return json(200, view.data);
}
