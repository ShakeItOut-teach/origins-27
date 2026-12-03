/**
 * Le résultat de la saison d'une partie figée à la fermeture (R-139, étape A) : ce que le
 * classement de la saison, le podium et l'écran de fermeture lisent. Calculé ici, par les
 * règles : le serveur le garde tel quel, et la base ne fait que trier par sa clé.
 */
import { GENE_FAMILIES, RANKING_IDS } from "@o27/data";
import type { ApexLineage, BannerId, GeneFamily, MutationId, RankingId } from "@o27/data";
import { apexLineage } from "./apex";
import { familyGenes } from "./genes";
import { playerScore } from "./power";
import { speciesOf } from "./species";
import type { PlayerState } from "./types";
import { seasonDay } from "./unlock";

export interface SeasonResult {
  /** Le nom de l'espèce, fabriqué par le jeu. */
  readonly name: string;
  readonly slot: number;
  readonly banner: BannerId | null;
  /** Sortie des eaux avant la fermeture. */
  readonly landed: boolean;
  /** Le jour de la saison où elle a pris pied sur la terre ferme. */
  readonly landedDay: number | null;
  /** La lignée que ses gènes dessinent, sortie des eaux ou non. */
  readonly lineage: ApexLineage;
  /** Ses deux familles de gènes les plus fortes, la plus forte d'abord. */
  readonly families: readonly { readonly family: GeneFamily; readonly genes: number }[];
  /** Ses mutations, dans l'ordre où elles ont été choisies. */
  readonly mutations: readonly MutationId[];
  readonly zone: number;
  readonly nucleus: number;
  readonly scores: Readonly<Record<RankingId, number>>;
  /** Les cellules adverses détruites dans les combats entre humains. */
  readonly kills: number;
}

/** Les deux familles les plus fortes ; à égalité, l'ordre des familles départage. */
function strongestFamilies(state: PlayerState): SeasonResult["families"] {
  return GENE_FAMILIES.map((family) => ({ family, genes: familyGenes(state, family) }))
    .filter((entry) => entry.genes > 0)
    .sort((one, other) => other.genes - one.genes)
    .slice(0, 2);
}

export function seasonResult(state: PlayerState): SeasonResult {
  const landed = state.apex !== null && state.apex.place > 0;
  const scores = {} as Record<RankingId, number>;
  for (const id of RANKING_IDS) scores[id] = playerScore(state, id);
  return {
    name: speciesOf(state).name,
    slot: state.slot,
    banner: state.alliance?.banner ?? null,
    landed,
    landedDay: landed ? seasonDay(state, state.apex.endsAt) : null,
    lineage: apexLineage(state),
    families: strongestFamilies(state),
    mutations: state.mutations,
    zone: state.zone,
    nucleus: state.organelles.nucleus,
    scores,
    kills: state.counters.duelPoints,
  };
}

/** Où et quand le joueur est entré dans la saison : ce qui départage deux égalités parfaites. */
export interface SeasonPlace {
  readonly world: number;
  readonly slot: number;
  /** L'instant où sa place a été prise, en millisecondes. */
  readonly takenAt: number;
}

/** Assez de chiffres pour tout entier sûr (2^53 en a 16). */
export const NUMBER_WIDTH = 16;
/** Un monde ou une place : au plus six chiffres. */
export const INDEX_WIDTH = 6;
export const INDEX_LIMIT = 10 ** INDEX_WIDTH - 1;

/** Un entier positif écrit sur une largeur fixe : deux clés se comparent alors comme des textes. */
export function digits(value: number, width: number): string {
  return String(Math.max(0, Math.floor(value))).padStart(width, "0");
}

/** Un nombre dont le plus petit doit passer devant : retourné, pour un tri décroissant. */
function earliest(value: number, width: number): string {
  return digits(Number.MAX_SAFE_INTEGER - value, width);
}

/**
 * La clé de classement de la saison : la plus grande passe devant. D'abord les sortis des eaux,
 * puis la puissance, puis la cellule, puis la place prise le plus tôt, puis le monde et la place
 * les plus petits. Deux joueurs n'ont jamais la même clé ; aucun tirage (spécification 6.2).
 */
export function seasonRankKey(result: SeasonResult, place: SeasonPlace): string {
  return [
    result.landed ? "1" : "0",
    digits(result.scores.power, NUMBER_WIDTH),
    digits(result.scores.cell, NUMBER_WIDTH),
    earliest(place.takenAt, NUMBER_WIDTH),
    digits(INDEX_LIMIT - place.world, INDEX_WIDTH),
    digits(INDEX_LIMIT - place.slot, INDEX_WIDTH),
  ].join("");
}
