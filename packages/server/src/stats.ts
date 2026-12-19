/**
 * Les statistiques du jeu, pour un gardien seulement : la base dit qui en est un. Aux chiffres
 * généraux s'ajoutent ceux de la saison en cours ; s'ils manquent, le reste suffit.
 */
import { SEASON_CLOSING } from "@o27/data";
import { DAY_MS } from "@o27/core";
import { dayOf } from "./community";
import { isRecord } from "./db";
import type { DbClient, DbResult } from "./db";
import { json, serverError } from "./http";
import type { GameResponse } from "./http";
import { latestSeason } from "./season";

export interface StatsDeps {
  readonly db: DbClient;
  readonly clock: () => number;
  readonly log: (error: unknown) => void;
}

/** Une partie des chiffres de la saison : sa valeur, ou `null` si elle a échoué. */
async function part(
  deps: StatsDeps,
  name: string,
  args: Readonly<Record<string, unknown>>,
): Promise<unknown> {
  const result: DbResult = await deps.db.rpc(name, args);
  if (result.error) deps.log(result.error);
  return result.data ?? null;
}

export async function handleStats(deps: StatsDeps, playerId: string): Promise<GameResponse> {
  const { data, error } = await deps.db.rpc("statistiques", {
    p_joueur: playerId,
    p_aujourdhui: dayOf(deps.clock()),
  });
  if (error !== null) {
    deps.log(error);
    return serverError();
  }
  // Seul un gardien reçoit des chiffres.
  if (data === null) return json(403, { error: "gardien" });
  // Le monde partagé de la saison en cours ; s'il manque, le reste des chiffres suffit.
  const row = (await latestSeason(deps.db, "id", deps.clock())).data;
  const season = isRecord(row) ? row.id : null;
  const shared = { p_joueur: playerId, p_saison: season };
  const today = { ...shared, p_aujourdhui: dayOf(deps.clock()) };
  const ocean = season === null ? null : await part(deps, "statistiques_ocean", today);
  // Les combats entre humains de la saison.
  const combats = season === null ? null : await part(deps, "statistiques_combats", today);
  // Les alliances : discussion, votes, guerres (que des totaux).
  const alliances = season === null ? null : await part(deps, "statistiques_alliances", shared);
  // La clôture de la saison (R-139, tâche A4) : parties à figer, figées, mises de côté.
  const closing = { ...shared, p_essais: SEASON_CLOSING.attempts };
  const cloture = season === null ? null : await part(deps, "statistiques_cloture", closing);
  // La terre ferme (règle C-17, ADR 0115) : rangs de terre lancés, récoltes des événements.
  const terre = season === null ? null : await part(deps, "statistiques_terre", shared);
  // Les héros (règle C-17, ADR 0135) : coffres, raretés obtenues, places, ambre.
  const heros = season === null ? null : await part(deps, "statistiques_heros", shared);
  // La réserve de départ (règle C-17, ADR 0141) : les retours des jours 1 à 11 et leurs stocks.
  const reserve = season === null ? null : await part(deps, "statistiques_reserve", shared);
  // Les gestes faits à l'écran (règle C-17) : des totaux par jour, hors saison.
  const gestes = await part(deps, "statistiques_gestes", {
    p_joueur: playerId,
    p_aujourdhui: dayOf(deps.clock()),
  });
  // Les notifications sur le téléphone (QV-20) : 7 jours par sorte, et les abonnés du moment.
  const notifications = await part(deps, "lire_stats_notifications", {
    p_depuis: dayOf(deps.clock() - 7 * DAY_MS),
  });
  // Le déménagement vers la nouvelle adresse (ADR 0132) : 30 jours de totaux par issue.
  const demenagements = await part(deps, "lire_stats_demenagements", {
    p_depuis: dayOf(deps.clock() - 30 * DAY_MS),
  });
  return json(200, {
    stats: {
      ...(isRecord(data) ? data : {}),
      ocean,
      combats,
      alliances,
      cloture,
      terre,
      heros,
      reserve,
      gestes,
      notifications,
      demenagements,
    },
  });
}
