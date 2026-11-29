/**
 * La saison en cours, lue dans la base, et la foule de la saison gardée une minute en mémoire.
 */
import { readCrowd } from "@o27/core";
import type { Crowd } from "@o27/core";
import { isRecord } from "./db";
import type { DbClient, DbResult } from "./db";

export interface Season {
  readonly id: number;
  /** Début de la saison, en millisecondes. */
  readonly start: number;
  /** Graine de la goutte, la même pour tous les joueurs de la saison. */
  readonly seed: number;
}

/** La dernière saison commencée : sa ligne, avec les colonnes demandées. */
export function latestSeason(db: DbClient, columns: string, now: number): PromiseLike<DbResult> {
  return db
    .from("saisons")
    .select(columns)
    .lte("debut", new Date(now).toISOString())
    .order("debut", { ascending: false })
    .limit(1)
    .maybeSingle();
}

/** Un nombre de la base : un entier `bigint` peut arriver en nombre ou en texte. */
function numberOf(value: unknown): number | null {
  if (typeof value === "number") return value;
  if (typeof value === "string" && value.trim() !== "") return Number(value);
  return null;
}

/** La saison d'une ligne de la base, ou `null` si la ligne n'a pas la forme attendue. */
export function readSeason(row: unknown): Season | null {
  if (!isRecord(row) || typeof row.debut !== "string") return null;
  const id = numberOf(row.id);
  const seed = numberOf(row.graine);
  if (id === null || seed === null) return null;
  return { id, start: Date.parse(row.debut), seed };
}

export type SeasonReply =
  | { readonly status: "open"; readonly season: Season }
  /** Aucune saison n'a commencé. */
  | { readonly status: "closed" }
  | { readonly status: "error"; readonly error: unknown };

export async function currentSeason(db: DbClient, now: number): Promise<SeasonReply> {
  const { data, error } = await latestSeason(db, "id, debut, graine", now);
  if (error !== null) return { status: "error", error };
  if (data === null) return { status: "closed" };
  const season = readSeason(data);
  if (season === null) return { status: "error", error: new Error("Saison illisible") };
  return { status: "open", season };
}

/** Une minute : une seule lecture de la foule par minute, quel que soit le nombre de joueurs. */
const CROWD_MS = 60_000;

export interface CrowdCache {
  /** La foule de la saison : vitrines des humains et prises dans les gisements. */
  readonly read: (season: number) => Promise<Crowd>;
  /** Oublie la foule : la prochaine visite la relira (un chef élu, une guerre déclarée). */
  readonly forget: () => void;
}

/** Si la lecture échoue, on l'écrit au journal et le jeu continue sans la foule. */
export function createCrowdCache(
  db: DbClient,
  clock: () => number,
  log: (error: unknown) => void,
): CrowdCache {
  let kept: { readonly season: number; readonly at: number; readonly cards: unknown } | null = null;
  return {
    async read(season) {
      const now = clock();
      if (kept !== null && kept.season === season && now - kept.at < CROWD_MS) {
        return readCrowd(kept.cards);
      }
      const { data, error } = await db.rpc("lire_foule", { p_saison: season });
      if (error !== null) {
        log(error);
        return readCrowd([]);
      }
      kept = { season, at: now, cards: data };
      return readCrowd(data);
    },
    forget: () => {
      kept = null;
    },
  };
}
