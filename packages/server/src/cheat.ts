/**
 * L'onglet « Triche », pour un gardien seulement (tâches R-142c et R-142d ; spécification R-142,
 * partie 6) : les signalements à regarder de la saison, les sanctions de la saison, et les boutons
 * « Pas de triche » et « Triche ». La base dit qui est gardien ; pour les autres, `403`, comme
 * pour les statistiques.
 *
 *   {}                                   → lire
 *   { ecarter: id }                      → écarter ce signalement (« Pas de triche »), puis lire
 *   { juger: { id, comptes: [{ numero, verdict }] } }
 *                                        → juger ce signalement compte par compte (« Triche »),
 *                                          puis lire ; `400 { status: "invalid" }` si le
 *                                          choix ne va pas
 *
 * Les deux boutons sont sans effet s'ils sont rejoués : un signalement déjà décidé ne change plus,
 * et la réponse est la liste à jour. La base vérifie, sous verrou, que le signalement est encore à
 * regarder ; c'est ce qui tient lieu d'identifiant d'ordre (règle B-05).
 *
 * Ni adresse, ni marque, ni identifiant de compte ne sortent d'ici (règle B-18) : le gardien voit
 * les comptes, désignés par leur numéro dans le signalement, les pillages et le nombre
 * de marques de son propre compte pour le jour (contrôle de l'en-tête fabriqué, partie 13).
 */
import { DAY_MS } from "@o27/core";
import {
  CHEAT,
  CheatJudgmentSchema,
  CheatViewSchema,
  SEASON_CLOSING,
  SEASON_DAYS,
} from "@o27/data";
import type { CheatJudgment } from "@o27/data";
import { dayOf } from "./community";
import { isRecord } from "./db";
import type { DbClient } from "./db";
import { json, serverError, STATUS } from "./http";
import type { GameResponse } from "./http";
import { latestSeason } from "./season";

export interface CheatDeps {
  readonly db: DbClient;
  readonly clock: () => number;
  readonly log: (error: unknown) => void;
}

type CheatRequest =
  | { readonly kind: "read" }
  | { readonly kind: "dismiss"; readonly id: number }
  | { readonly kind: "judge"; readonly judgment: CheatJudgment }
  | { readonly kind: "invalid" };

/**
 * Ce que demande le gardien : lire, écarter ou juger un signalement ; `invalid` pour un
 * « Triche » dont le choix ne va pas ; `null` si le corps ne va pas.
 */
function requestOf(body: unknown): CheatRequest | null {
  if (body === null || body === undefined) return { kind: "read" };
  if (!isRecord(body)) return null;
  const keys = Object.keys(body);
  if (keys.length === 0) return { kind: "read" };
  if (keys.length !== 1) return null;
  const id = body.ecarter;
  if (keys[0] === "ecarter") {
    return typeof id === "number" && Number.isSafeInteger(id) && id >= 1
      ? { kind: "dismiss", id }
      : null;
  }
  if (keys[0] !== "juger") return null;
  const judgment = CheatJudgmentSchema.safeParse(body.juger);
  return judgment.success ? { kind: "judge", judgment: judgment.data } : { kind: "invalid" };
}

/**
 * Écarte ou juge, selon la demande. `null` quand c'est fait (ou déjà décidé) ; sinon la réponse
 * à renvoyer tout de suite : `403` pour qui n'est pas gardien, `400` pour un choix qui ne va pas.
 */
async function decide(
  deps: CheatDeps,
  playerId: string,
  request: CheatRequest,
): Promise<GameResponse | null> {
  if (request.kind === "read") return null;
  // Un choix qui ne va pas, refusé par le schéma comme par la base : la même réponse (règle
  // B-15), sans rien demander à la base.
  if (request.kind === "invalid") return json(STATUS.invalid, { status: "invalid" });
  const { data, error } =
    request.kind === "dismiss"
      ? await deps.db.rpc("ecarter_signalement", { p_joueur: playerId, p_signalement: request.id })
      : await deps.db.rpc("juger_signalement", {
          p_joueur: playerId,
          p_signalement: request.judgment.id,
          p_choix: request.judgment.comptes,
          p_ecart: CHEAT.friendsGapPercent,
        });
  if (error !== null) {
    deps.log(error);
    return serverError();
  }
  if (data === null) return json(403, { error: "gardien" });
  if (data === "choix") return json(STATUS.invalid, { status: "invalid" });
  return null;
}

/**
 * La purge des signalements, et celle des sanctions, lancées avec l'effacement des saisons
 * finies : un signalement ou une sanction part `reportDays` jours après la fin de sa saison, par
 * lots bornés.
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

  // Seul un gardien écarte ou juge.
  const decided = await decide(deps, playerId, request);
  if (decided !== null) return decided;

  const now = deps.clock();
  // Une panne de la base n'est jamais « aucun signalement » (règle C-05).
  const found = await latestSeason(deps.db, "id", now);
  if (found.error !== null) {
    deps.log(found.error);
    return serverError();
  }
  const season = isRecord(found.data) ? found.data.id : null;
  const { data, error } = await deps.db.rpc("lire_triche_et_sanctions", {
    p_joueur: playerId,
    p_saison: season,
    p_aujourdhui: dayOf(now),
    p_ecart: CHEAT.friendsGapPercent,
  });
  if (error !== null) {
    deps.log(error);
    return serverError();
  }
  // Seul un gardien lit.
  if (data === null) return json(403, { error: "gardien" });
  const view = CheatViewSchema.safeParse(data);
  if (!view.success) {
    deps.log(new Error("lire_triche_et_sanctions : réponse illisible"));
    return serverError();
  }
  return json(200, view.data);
}
