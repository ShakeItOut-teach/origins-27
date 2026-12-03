/**
 * Le décompte d'un monde à la fermeture (R-139, tâche A4 ; spécification fin de saison, parties
 * 4.3, 6.2 et 7). Quand toutes les parties d'un monde sont figées, le moteur donne le rang de
 * chacun dans son monde, et les lignes de ce monde qui peuvent monter sur le podium de la saison :
 * ses premières bannières, son premier dans chacune des cinq autres catégories, et l'APEX de
 * chaque lignée sortie des eaux (ADR 0056 : « Un par lignée »). Chaque ligne porte sa clé : la
 * base ne fait que trier par elle, tous mondes confondus (règle B-03). Aucun hasard (ADR 0018).
 */
import { APEX_LINEAGES, BANNER_IDS, RANKING_IDS, SEASON_CLOSING } from "@o27/data";
import type { ApexLineage, BannerId, RankingId } from "@o27/data";
import { digits, INDEX_LIMIT, INDEX_WIDTH, NUMBER_WIDTH } from "./season-result";
import type { SeasonResult } from "./season-result";

/** Une partie figée d'un monde, telle que la base la garde : son joueur, sa clé, son résultat. */
export interface CountedPlayer {
  readonly player: string;
  readonly world: number;
  /** La clé de classement de la saison (`seasonRankKey`) : la plus grande passe devant. */
  readonly key: string;
  readonly result: SeasonResult;
}

/** Les cinq catégories qui ont chacune leur premier sur le podium. */
type FirstRanking = Exclude<RankingId, "power">;
const FIRST_RANKINGS = RANKING_IDS.filter((id): id is FirstRanking => id !== "power");

export type PodiumKind = "banner" | `first:${FirstRanking}` | `apex:${ApexLineage}`;

/** Une bannière d'un monde : deux mondes ne partagent rien. */
export interface BannerEntry {
  readonly banner: BannerId;
  readonly world: number;
  /** Ses membres humains : les organismes simulés ne comptent pas. */
  readonly humans: number;
  /** La puissance à la fermeture de ses membres humains, additionnée. */
  readonly power: number;
  /** La lignée la plus fréquente chez ses membres. */
  readonly lineage: ApexLineage;
}

/** Un joueur sur le podium : sans son identifiant (règle C-09), avec son monde et son résultat. */
export interface PlayerEntry {
  readonly world: number;
  readonly result: SeasonResult;
}

export interface PodiumLine {
  readonly kind: PodiumKind;
  readonly key: string;
  readonly entry: BannerEntry | PlayerEntry;
}

export interface WorldTally {
  /** Le rang de chacun dans son monde, du premier au dernier. */
  readonly ranks: readonly { readonly player: string; readonly rank: number }[];
  readonly lines: readonly PodiumLine[];
  /** Les lignées sorties des eaux dans ce monde, et combien de joueurs, dans l'ordre des lignées. */
  readonly lineages: readonly { readonly lineage: ApexLineage; readonly count: number }[];
}

/** Ce que le podium de la saison lit : combien de lignes de chaque sorte, les plus grandes clés. */
export const PODIUM_KINDS: readonly { readonly kind: PodiumKind; readonly count: number }[] = [
  { kind: "banner", count: SEASON_CLOSING.podiumBanners },
  ...FIRST_RANKINGS.map((id) => ({ kind: `first:${id}` as const, count: 1 })),
  ...APEX_LINEAGES.map((lineage) => ({ kind: `apex:${lineage}` as const, count: 1 })),
];

/** Deux chiffres suffisent pour l'ordre des bannières. */
const BANNER_WIDTH = 2;

/**
 * La clé d'une bannière : la puissance additionnée, puis le plus de membres, puis le monde le
 * plus petit, puis l'ordre des bannières (spécification, partie 7). La plus grande passe devant.
 */
export function bannerKey(power: number, humans: number, world: number, banner: BannerId): string {
  return [
    digits(power, NUMBER_WIDTH),
    digits(humans, INDEX_WIDTH),
    digits(INDEX_LIMIT - world, INDEX_WIDTH),
    digits(BANNER_IDS.length - BANNER_IDS.indexOf(banner), BANNER_WIDTH),
  ].join("");
}

/** La plus grande clé d'abord. Les clés d'une même sorte ont toutes la même longueur. */
function byKey<T extends { readonly key: string }>(one: T, other: T): number {
  if (one.key === other.key) return 0;
  return one.key > other.key ? -1 : 1;
}

/** La lignée la plus fréquente ; à égalité, l'ordre des lignées départage. */
function commonLineage(members: readonly CountedPlayer[]): ApexLineage {
  let best: ApexLineage = APEX_LINEAGES[0];
  let most = 0;
  for (const lineage of APEX_LINEAGES) {
    const count = members.filter((member) => member.result.lineage === lineage).length;
    if (count > most) {
      best = lineage;
      most = count;
    }
  }
  return best;
}

function bannerLines(sorted: readonly CountedPlayer[]): PodiumLine[] {
  const lines: PodiumLine[] = [];
  for (const banner of BANNER_IDS) {
    const members = sorted.filter((player) => player.result.banner === banner);
    const first = members[0];
    if (first === undefined) continue;
    const power = members.reduce((sum, member) => sum + member.result.scores.power, 0);
    const entry: BannerEntry = {
      banner,
      world: first.world,
      humans: members.length,
      power,
      lineage: commonLineage(members),
    };
    lines.push({
      kind: "banner",
      key: bannerKey(power, members.length, first.world, banner),
      entry,
    });
  }
  return lines.sort(byKey).slice(0, SEASON_CLOSING.podiumBanners);
}

/** Le premier d'une catégorie : le plus haut score, puis la clé de la saison. */
function firstLines(sorted: readonly CountedPlayer[]): PodiumLine[] {
  const lines: PodiumLine[] = [];
  for (const id of FIRST_RANKINGS) {
    const keyed = sorted.map((player) => ({
      player,
      key: digits(player.result.scores[id], NUMBER_WIDTH) + player.key,
    }));
    const best = keyed.sort(byKey)[0];
    if (best === undefined) continue;
    const entry: PlayerEntry = { world: best.player.world, result: best.player.result };
    lines.push({ kind: `first:${id}`, key: best.key, entry });
  }
  return lines;
}

/** Le plus puissant de chaque lignée sortie des eaux : le premier par la clé de la saison. */
function apexLines(sorted: readonly CountedPlayer[]): PodiumLine[] {
  const lines: PodiumLine[] = [];
  for (const lineage of APEX_LINEAGES) {
    const best = sorted.find((player) => player.result.landed && player.result.lineage === lineage);
    if (best === undefined) continue;
    const entry: PlayerEntry = { world: best.world, result: best.result };
    lines.push({ kind: `apex:${lineage}`, key: best.key, entry });
  }
  return lines;
}

/** Le décompte d'un monde dont toutes les parties sont figées. */
export function worldTally(players: readonly CountedPlayer[]): WorldTally {
  const sorted = [...players].sort(byKey);
  const lineages = APEX_LINEAGES.map((lineage) => ({
    lineage,
    count: sorted.filter((player) => player.result.landed && player.result.lineage === lineage)
      .length,
  })).filter((entry) => entry.count > 0);
  return {
    ranks: sorted.map((player, index) => ({ player: player.player, rank: index + 1 })),
    lines: [...bannerLines(sorted), ...firstLines(sorted), ...apexLines(sorted)],
    lineages,
  };
}
