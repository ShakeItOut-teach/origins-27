/**
 * La part des espèces par mutation (QV-18, ADR 0082) : sous un gène de la grille (ADR 0112),
 * « 38 % des espèces l'ont choisi cette saison ». Ne comptent que les joueurs, par leurs ordres acceptés
 * (les rivaux simulés n'ont pas de mutation, règle B-26). Personne n'est nommé, et rien ne se
 * montre sous `MUTATION_SHARE.minPlayers` joueurs ayant choisi.
 */
import { BALANCE, MUTATION_IDS, MUTATION_SHARE } from "@o27/data";
import type { MutationId } from "@o27/data";
import { isRecord } from "./db";
import type { DbClient } from "./db";
import { json, serverError } from "./http";
import type { GameResponse } from "./http";
import type { OrderReply } from "./service";

/** Un gène que le joueur vient de prendre, et si c'est le premier de sa saison. */
export interface MutationPick {
  readonly mutation: MutationId;
  readonly first: boolean;
}

/**
 * Les gènes qu'un ordre vient de faire prendre, deux au plus (une ligne de la grille) ; aucun pour
 * un refus ni pour un ordre rejoué. Le premier gène de la saison fait entrer le joueur au total.
 */
export function chosenGenes(reply: OrderReply): MutationPick[] {
  if (reply.status !== "done" || !reply.outcome.ok || reply.replayed === true) return [];
  const event = reply.outcome.events.find((entry) => entry.type === "genesChosen");
  if (event?.type !== "genesChosen") return [];
  const before = reply.state.mutations.length - event.genes.length;
  return event.genes.map((mutation, index) => ({ mutation, first: before + index === 0 }));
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
  const chosen: (readonly [MutationId, number])[] = [];
  const picks = new Map<number, number>();
  for (const id of MUTATION_IDS) {
    const count = counts[id] ?? 0;
    if (!isCount(count)) return null;
    const { row } = BALANCE.mutations[id];
    chosen.push([id, count]);
    picks.set(row, (picks.get(row) ?? 0) + count);
  }
  const shares: Partial<Record<MutationId, number>> = {};
  for (const [id, count] of chosen) {
    const players = (picks.get(BALANCE.mutations[id].row) ?? 0) / BALANCE.geneGrid.perRow;
    if (players < MUTATION_SHARE.minPlayers) continue;
    shares[id] = Math.min(100, Math.round((count * 100) / players));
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
