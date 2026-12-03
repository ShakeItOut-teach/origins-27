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
import { CHEAT, CheatViewSchema, SEASON_CLOSING, SEASON_DAYS } from "@o27/data";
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

/**
 * La purge des signalements, lancée avec l'effacement des saisons finies : un signalement part
 * `reportDays` jours après la fin de sa saison, par lots bornés.
 */
export function reportsPurge(now: number): Readonly<Record<string, unknown>> {
  return {
    p_purger_avant: new Date(now - (SEASON_DAYS + CHEAT.reportDays) * DAY_MS).toISOString(),
    p_limite: SEASON_CLOSING.purgeBatch,
  };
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

  const now = deps.clock();
  // Une panne de la base n'est jamais « aucun signalement » (règle C-05).
  const found = await latestSeason(deps.db, "id", now);
  if (found.error !== null) {
    deps.log(found.error);
    return serverError();
  }
  const season = isRecord(found.data) ? found.data.id : null;
  const { data, error } = await deps.db.rpc("lire_triche", {
    p_joueur: playerId,
    p_saison: season,
    p_aujourdhui: dayOf(now),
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
