/**
 * La part des espèces par mutation (QV-18, ADR 0082) : sous une mutation proposée, « 38 % des
 * espèces l'ont choisie cette saison ». Ne comptent que les joueurs, par leurs ordres acceptés
 * (les rivaux simulés n'ont pas de mutation, règle B-26). Personne n'est nommé, et rien ne se
 * montre sous `MUTATION_SHARE.minPlayers` joueurs ayant choisi.
 */
import { MUTATION_IDS, MUTATION_SHARE } from "@o27/data";
import type { MutationId } from "@o27/data";
import { isRecord } from "./db";
import type { DbClient } from "./db";
import { json, serverError } from "./http";
import type { GameResponse } from "./http";
import type { OrderReply } from "./service";

/** Une mutation que le joueur vient de choisir, et si c'est sa première de la saison. */
export interface MutationPick {
  readonly mutation: MutationId;
  readonly first: boolean;
}

/** La mutation qu'un ordre vient de faire choisir ; rien pour un refus ni pour un ordre rejoué. */
export function chosenMutation(reply: OrderReply): MutationPick | null {
  if (reply.status !== "done" || !reply.outcome.ok || reply.replayed === true) return null;
  for (const event of reply.outcome.events) {
    if (event.type === "mutationChosen") {
      return { mutation: event.mutation, first: reply.state.mutations.length === 1 };
    }
  }
  return null;
}

/** Ce que lit l'appareil : la part de chaque mutation, en pour cent, au-delà du seuil seulement. */
export interface MutationShares {
  readonly shares: Readonly<Partial<Record<MutationId, number>>>;
}

const isCount = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0;

/**
 * Les parts, depuis les compteurs de la base ({ "": total, mutation: joueurs }). Sous le seuil,
 * aucune. `null` si la réponse n'a pas la forme attendue.
 */
export function sharesOf(counts: unknown): MutationShares | null {
  if (!isRecord(counts)) return null;
  const total = counts[""] ?? 0;
  if (!isCount(total)) return null;
  if (total < MUTATION_SHARE.minPlayers) return { shares: {} };
  const shares: Partial<Record<MutationId, number>> = {};
  for (const id of MUTATION_IDS) {
    const chosen = counts[id] ?? 0;
    if (!isCount(chosen)) return null;
    shares[id] = Math.min(100, Math.round((chosen * 100) / total));
  }
  return { shares };
}

/** POST …/mutations : les parts de la saison en cours. */
export async function handleMutationShares(
  deps: { readonly db: DbClient; readonly log: (error: unknown) => void },
  seasonId: number,
): Promise<GameResponse> {
  const { data, error } = await deps.db.rpc("lire_parts_mutations", { p_saison: seasonId });
  const shares = error === null ? sharesOf(data ?? {}) : null;
  if (shares === null) {
    deps.log(error ?? new Error("lire_parts_mutations : réponse illisible"));
    return serverError();
  }
  return json(200, shares);
}
