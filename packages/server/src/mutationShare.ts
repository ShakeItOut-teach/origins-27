/**
 * La part des espèces par mutation (QV-18, ADR 0082) : sous un gène de la grille (ADR 0112),
 * « 38 % des espèces l'ont choisi cette saison ». Ne comptent que les joueurs, par leurs ordres acceptés
 * (les rivaux simulés n'ont pas de mutation, règle B-26). Personne n'est nommé, et rien ne se
 * montre sous `MUTATION_SHARE.minPlayers` joueurs ayant choisi.
 */
import { ownedInRow } from "@o27/core";
import { BALANCE, MUTATION_IDS, MUTATION_SHARE } from "@o27/data";
import type { MutationId } from "@o27/data";
import { isCount, isRecord } from "./db";
import type { DbClient } from "./db";
import { json, serverError } from "./http";
import type { GameResponse } from "./http";
import type { OrderReply } from "./service";

const ROWS_ALONE = [
  { row: 1, first: "rowOneFirstAlone", second: "rowOneSecondAlone" },
  { row: 2, first: "rowTwoFirstAlone", second: "rowTwoSecondAlone" },
  { row: 3, first: "rowThreeFirstAlone", second: "rowThreeSecondAlone" },
] as const;
type AloneCount = (typeof ROWS_ALONE)[number]["first" | "second"];

/** Un gène que le joueur vient de prendre, et si c'est le premier de sa saison. */
export interface MutationPick {
  readonly mutation: MutationId | AloneCount;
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
  const picks: MutationPick[] = event.genes.map((mutation, index) => ({
    mutation,
    first: before + index === 0,
  }));
  const alone = ROWS_ALONE.find(({ row }) => row === event.row);
  if (event.genes.length !== 1 || alone === undefined) return picks;
  const owned = ownedInRow(reply.state, event.row).length;
  return [...picks, { mutation: owned === 1 ? alone.first : alone.second, first: false }];
}

/** Ce que lit l'appareil : la part de chaque mutation, en pour cent, au-delà du seuil seulement. */
export interface MutationShares {
  readonly shares: Readonly<Partial<Record<MutationId, number>>>;
}

function picksByRow(counts: Readonly<Record<string, unknown>>): Map<number, number> | null {
  const picks = new Map<number, number>();
  const add = (row: number, count: number) => picks.set(row, (picks.get(row) ?? 0) + count);
  for (const id of MUTATION_IDS) {
    const count = counts[id] ?? 0;
    if (!isCount(count)) return null;
    add(BALANCE.mutations[id].row, count);
  }
  for (const { row, first, second } of ROWS_ALONE) {
    const firsts = counts[first] ?? 0;
    const seconds = counts[second] ?? 0;
    if (!isCount(firsts) || !isCount(seconds)) return null;
    add(row, firsts - seconds);
  }
  return picks;
}

/**
 * Les parts, depuis les compteurs de la base ({ "": total, mutation: joueurs }). Sous le seuil,
 * aucune. `null` si la réponse n'a pas la forme attendue.
 */
export function sharesOf(counts: unknown): MutationShares | null {
  if (!isRecord(counts)) return null;
  const total = counts[""] ?? 0;
  if (!isCount(total)) return null;
  if (total < MUTATION_SHARE.minPlayers) return { shares: {} };
  const picks = picksByRow(counts);
  if (picks === null) return null;
  const shares: Partial<Record<MutationId, number>> = {};
  for (const id of MUTATION_IDS) {
    const players = (picks.get(BALANCE.mutations[id].row) ?? 0) / BALANCE.geneGrid.perRow;
    if (players < MUTATION_SHARE.minPlayers) continue;
    shares[id] = Math.min(100, Math.round((Number(counts[id] ?? 0) * 100) / players));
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
