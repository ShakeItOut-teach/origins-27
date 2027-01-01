/**
 * La grille des gènes (ADR 0112) : trois lignes de quatre gènes, une colonne par famille. Le
 * joueur prend deux gènes par ligne, pour toujours ; les deux autres sont écartés. Les lignes
 * s'ouvrent une à une, à leur palier. Le prix d'une ligne est le carré de celui de la ligne
 * d'avant. Aucun tirage : les quatre gènes de la ligne sont toujours là (ADR 0018).
 */
import { BALANCE, GENE_FAMILIES, GENE_ROWS, MUTATION_IDS } from "@o27/data";
import type { MutationId, Order, ResourceId } from "@o27/data";
import { genomeLevel, genomeNeed, mutationCostPercent } from "./buildings";
import { MICRO } from "./types";
import type { GameEvent, OrderErrorCode, OrganelleNeed, PlayerState } from "./types";

const GRID = BALANCE.geneGrid;

type Outcome =
  | { readonly state: PlayerState; readonly events: readonly GameEvent[] }
  | { readonly error: OrderErrorCode; readonly missing?: readonly OrganelleNeed[] };

/** Les ordres des gènes : la grille, et les deux anciens ordres du tirage, refusés. */
export type GeneOrder = Extract<
  Order,
  { readonly type: "chooseGenes" | "chooseMutation" | "buyMutation" }
>;

const GENE_ORDER_TYPES: ReadonlySet<Order["type"]> = new Set([
  "chooseGenes",
  "chooseMutation",
  "buyMutation",
]);

export function isGeneOrder(order: Order): order is GeneOrder {
  return GENE_ORDER_TYPES.has(order.type);
}

/** Les gènes d'une ligne, dans l'ordre des colonnes (les familles). */
export function rowGenes(row: number): MutationId[] {
  return GENE_FAMILIES.flatMap((family) =>
    MUTATION_IDS.filter(
      (id) => BALANCE.mutations[id].row === row && BALANCE.mutations[id].family === family,
    ),
  );
}

/** Le palier où s'ouvre une ligne. */
export function rowTier(row: number): number {
  return GRID.rowTiers[row - 1] ?? Number.POSITIVE_INFINITY;
}

/** Les gènes que le joueur porte dans une ligne, dans l'ordre où il les a pris. */
export function ownedInRow(state: PlayerState, row: number): MutationId[] {
  return state.mutations.filter((id) => BALANCE.mutations[id].row === row);
}

/** La ligne où l'on choisit : la première qui a moins de gènes que demandé ; aucune à la fin. */
export function openRow(state: PlayerState): number | null {
  for (let row = 1; row <= GENE_ROWS; row += 1) {
    if (ownedInRow(state, row).length < GRID.perRow) return row;
  }
  return null;
}

/** Une ligne validée : ses gènes sont pris, les autres écartés pour toujours. */
export function rowDone(state: PlayerState, row: number): boolean {
  return ownedInRow(state, row).length >= GRID.perRow;
}

/** Un gène écarté : dans une ligne validée, et pas pris. */
export function geneDiscarded(state: PlayerState, id: MutationId): boolean {
  return rowDone(state, BALANCE.mutations[id].row) && !state.mutations.includes(id);
}

/**
 * Le prix d'une ligne, pour tous ses gènes, en millionièmes : la base à la première ligne, puis
 * le carré du prix de la ligne d'avant ; le Plasmide le fait baisser (ADR 0104).
 */
export function rowPrice(state: PlayerState, row: number): Readonly<Record<ResourceId, number>> {
  const amount = GRID.price.base ** (2 ** (row - 1)) * MICRO;
  const price = Math.floor((amount * (100 + mutationCostPercent(state))) / 100);
  return { sugar: 0, bricks: 0, proteins: 0, [GRID.price.resource]: price };
}

export interface GeneRowOffer {
  readonly row: number;
  /** Les quatre gènes de la ligne, dans l'ordre des colonnes. */
  readonly genes: readonly MutationId[];
  /** Combien de gènes il reste à prendre dans la ligne. */
  readonly take: number;
  readonly price: Readonly<Record<ResourceId, number>>;
  /** Ce qui empêche de choisir maintenant : la ligne pas encore ouverte, ou le Plasmide. */
  readonly blocked: "locked" | "needsOrganelle" | null;
  readonly missing: readonly OrganelleNeed[];
}

/** La ligne ouverte, son prix, et ce qui empêcherait d'y choisir ; rien quand tout est choisi. */
export function geneRowOffer(state: PlayerState): GeneRowOffer | null {
  const row = openRow(state);
  if (row === null) return null;
  // La première ligne mène le tutoriel au palier 3 : elle ne demande aucun organite.
  const missing = row > 1 && genomeLevel(state) < 1 ? genomeNeed(1) : [];
  let blocked: GeneRowOffer["blocked"] = missing.length > 0 ? "needsOrganelle" : null;
  if (rowTier(row) > state.tier) blocked = "locked";
  return {
    row,
    genes: rowGenes(row),
    take: GRID.perRow - ownedInRow(state, row).length,
    price: rowPrice(state, row),
    blocked,
    missing,
  };
}

/** Une ligne est-elle ouverte, à son palier ? Le Plasmide peut encore manquer : il se bâtit. */
export function canChooseGenes(state: PlayerState): boolean {
  const offer = geneRowOffer(state);
  return offer !== null && offer.blocked !== "locked";
}

/** Les gènes donnés conviennent-ils à la ligne : le bon nombre, tous dedans, distincts, libres ? */
function fits(state: PlayerState, offer: GeneRowOffer, genes: readonly MutationId[]): boolean {
  return (
    genes.length >= 1 &&
    genes.length <= offer.take &&
    new Set(genes).size === genes.length &&
    genes.every((id) => offer.genes.includes(id) && !state.mutations.includes(id))
  );
}

export function genesPrice(offer: Pick<GeneRowOffer, "price" | "take">, count: number): number {
  return Math.ceil((offer.price[GRID.price.resource] * count) / GRID.perRow);
}

/** Prendre les gènes de la ligne ouverte, dans l'ordre du joueur, en payant la ligne. */
export function chooseGenes(state: PlayerState, genes: readonly MutationId[]): Outcome {
  const offer = geneRowOffer(state);
  if (offer === null) return { error: "noMoreMutations" };
  if (offer.blocked === "needsOrganelle") return { error: offer.blocked, missing: offer.missing };
  if (offer.blocked !== null) return { error: offer.blocked };
  if (!fits(state, offer, genes)) return { error: "notInOffer" };
  const resource = GRID.price.resource;
  const price = genesPrice(offer, genes.length);
  if (state.resources[resource] < price) return { error: "insufficient" };
  return {
    state: {
      ...state,
      // Une mutation tirée avant la grille et jamais choisie ne se propose plus.
      mutationOffer: null,
      mutations: [...state.mutations, ...genes],
      resources: { ...state.resources, [resource]: state.resources[resource] - price },
      counters: {
        ...state.counters,
        mutationsChosen: state.counters.mutationsChosen + genes.length,
      },
    },
    events: [{ type: "genesChosen", at: state.now, row: offer.row, genes, price }],
  };
}

/**
 * Les ordres des gènes. Le tirage n'existe plus : un site resté ouvert sur l'ancienne version
 * reçoit un refus qu'il connaît (règle C-16).
 */
export function geneOrder(state: PlayerState, order: GeneOrder): Outcome {
  if (order.type === "chooseGenes") return chooseGenes(state, order.genes);
  return { error: order.type === "chooseMutation" ? "noOffer" : "noMoreMutations" };
}

/**
 * Les deux traits du joueur : le premier passe par le premier gène pris dans chaque ligne, le
 * second par le second. Un trait s'arrête à la première ligne où il n'a pas de gène.
 */
export function geneTraits(state: PlayerState): readonly (readonly MutationId[])[] {
  return Array.from({ length: GRID.perRow }, (_, index) => {
    const trait: MutationId[] = [];
    for (let row = 1; row <= GENE_ROWS; row += 1) {
      const gene = ownedInRow(state, row)[index];
      if (gene === undefined) break;
      trait.push(gene);
    }
    return trait;
  });
}
