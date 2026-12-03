/**
 * Le podium de la saison et la ligne du joueur, tels que le chemin `podium` les envoie (R-139,
 * tâches A4 et A5 ; spécification fin de saison, partie 7). Relus champ par champ : un nom de
 * lignée, de famille, de mutation ou de bannière inconnu est écarté, rien n'est cru sur parole.
 */
import { APEX_LINEAGES, BANNER_IDS, GENE_FAMILIES, MUTATION_IDS, RANKING_IDS } from "@o27/data";
import type { ApexLineage, BannerId, GeneFamily, MutationId, RankingId } from "@o27/data";
import { isRecord, num, rows, text } from "./read";

/** Ce que l'écran montre d'une espèce figée à la fermeture. */
export interface ClosedSpecies {
  readonly name: string;
  readonly banner: BannerId | null;
  readonly landed: boolean;
  readonly landedDay: number | null;
  readonly lineage: ApexLineage | null;
  readonly families: readonly { readonly family: GeneFamily; readonly genes: number }[];
  readonly mutations: readonly MutationId[];
  readonly zone: number;
  readonly nucleus: number;
  readonly power: number;
  readonly cell: number;
  readonly kills: number;
}

export interface PodiumPlayer {
  readonly world: number;
  readonly species: ClosedSpecies;
}

export interface PodiumBanner {
  readonly banner: BannerId;
  readonly world: number;
  readonly humans: number;
  readonly lineage: ApexLineage | null;
}

export interface SeasonPodium {
  readonly players: readonly PodiumPlayer[];
  readonly banners: readonly PodiumBanner[];
  readonly firsts: readonly (PodiumPlayer & { readonly ranking: RankingId })[];
  readonly apex: readonly (PodiumPlayer & { readonly lineage: ApexLineage })[];
  readonly lineages: readonly { readonly lineage: ApexLineage; readonly count: number }[];
}

/** La ligne du joueur : ses rangs sont nuls tant qu'ils se comptent. */
export interface PodiumMine {
  readonly world: number;
  readonly worldRank: number | null;
  readonly seasonRank: number | null;
  readonly species: ClosedSpecies;
}

export interface PodiumReply {
  /** Nul tant que le podium se compte. */
  readonly podium: SeasonPodium | null;
  /** Nulle tant que la partie du joueur n'est pas figée. */
  readonly mine: PodiumMine | null;
}

function oneOf<T extends string>(list: readonly T[], value: unknown): T | null {
  return list.find((item) => item === value) ?? null;
}

function rank(value: unknown): number | null {
  const found = num(value);
  return found >= 1 ? Math.floor(found) : null;
}

/** Le résultat de la saison d'une partie figée (`SeasonResult` du moteur), relu. */
export function readSpecies(value: unknown): ClosedSpecies | null {
  if (!isRecord(value) || text(value.name) === "") return null;
  const scores = isRecord(value.scores) ? value.scores : {};
  const landed = value.landed === true;
  return {
    name: text(value.name),
    banner: oneOf(BANNER_IDS, value.banner),
    landed,
    landedDay: landed ? rank(value.landedDay) : null,
    lineage: oneOf(APEX_LINEAGES, value.lineage),
    families: rows(value.families).flatMap((row) => {
      const family = oneOf(GENE_FAMILIES, row.family);
      return family === null ? [] : [{ family, genes: num(row.genes) }];
    }),
    mutations: (Array.isArray(value.mutations) ? value.mutations : []).flatMap((id: unknown) => {
      const mutation = oneOf(MUTATION_IDS, id);
      return mutation === null ? [] : [mutation];
    }),
    zone: num(value.zone),
    nucleus: num(value.nucleus),
    power: num(scores.power),
    cell: num(scores.cell),
    kills: num(value.kills),
  };
}

function readPlayer(value: unknown): PodiumPlayer | null {
  if (!isRecord(value)) return null;
  const species = readSpecies(value.result ?? value.resultat);
  return species === null ? null : { world: num(value.world ?? value.monde), species };
}

/**
 * Les APEX dans l'ordre de la puissance, puis de la cellule, puis du monde le plus petit, puis de
 * l'ordre des lignées : sans hasard (spécification, partie 7). Le podium ne garde pas la clé de
 * chaque APEX ; ces règles suivent la sienne sauf l'heure de prise de place, que l'écran n'a pas.
 */
function apexOrder(
  one: PodiumPlayer & { readonly lineage: ApexLineage },
  other: PodiumPlayer & { readonly lineage: ApexLineage },
): number {
  return (
    other.species.power - one.species.power ||
    other.species.cell - one.species.cell ||
    one.world - other.world ||
    APEX_LINEAGES.indexOf(one.lineage) - APEX_LINEAGES.indexOf(other.lineage)
  );
}

function readLines(value: unknown): Pick<SeasonPodium, "banners" | "firsts" | "apex"> {
  const banners: PodiumBanner[] = [];
  const firsts: (PodiumPlayer & { readonly ranking: RankingId })[] = [];
  const apex: (PodiumPlayer & { readonly lineage: ApexLineage })[] = [];
  for (const line of rows(value)) {
    const [kind, detail] = text(line.sorte).split(":");
    const entry = isRecord(line.entree) ? line.entree : {};
    const banner = oneOf(BANNER_IDS, entry.banner);
    if (kind === "banner" && banner !== null) {
      const lineage = oneOf(APEX_LINEAGES, entry.lineage);
      banners.push({ banner, world: num(entry.world), humans: num(entry.humans), lineage });
    }
    const player = readPlayer(entry);
    const ranking = oneOf(RANKING_IDS, detail);
    if (kind === "first" && ranking !== null && player !== null)
      firsts.push({ ...player, ranking });
    const lineage = oneOf(APEX_LINEAGES, detail);
    if (kind === "apex" && lineage !== null && player !== null) apex.push({ ...player, lineage });
  }
  return { banners, firsts, apex: apex.sort(apexOrder) };
}

function readSeasonPodium(value: unknown): SeasonPodium | null {
  if (!isRecord(value)) return null;
  const players = rows(value.joueurs).flatMap((row) => {
    const player = readPlayer(row);
    return player === null ? [] : [player];
  });
  const lineages = rows(value.lignees)
    .flatMap((row) => {
      const lineage = oneOf(APEX_LINEAGES, row.lignee);
      const count = num(row.nombre);
      return lineage === null || count <= 0 ? [] : [{ lineage, count }];
    })
    .sort(
      (one, other) =>
        other.count - one.count ||
        APEX_LINEAGES.indexOf(one.lineage) - APEX_LINEAGES.indexOf(other.lineage),
    );
  return { players, ...readLines(value.lignes), lineages };
}

function readMine(value: unknown): PodiumMine | null {
  if (!isRecord(value)) return null;
  const species = readSpecies(value.resultat);
  if (species === null) return null;
  return {
    world: num(value.monde),
    worldRank: rank(value.rangMonde),
    seasonRank: rank(value.rangSaison),
    species,
  };
}

/** La réponse du chemin `podium` ; `null` si elle n'en a pas la forme. */
export function readPodiumReply(payload: unknown): PodiumReply | null {
  if (!isRecord(payload) || payload.status !== "done") return null;
  return { podium: readSeasonPodium(payload.podium), mine: readMine(payload.player) };
}

/** Demande le podium au serveur ; `null` s'il ne répond pas, refuse, ou répond autre chose. */
export async function askPodium(
  call: (path: string, body: unknown) => Promise<Response>,
): Promise<PodiumReply | null> {
  try {
    const response = await call("podium", {});
    return response.ok ? readPodiumReply(await response.json()) : null;
  } catch {
    return null;
  }
}
