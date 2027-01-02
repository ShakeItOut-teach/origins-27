/**
 * La saison en cours, lue dans la base, et la foule de chaque monde gardée une minute en mémoire.
 */
import {
  CROWD_MAX_TAKEN,
  HALL_OF_FAME_LINES,
  HALL_OF_FAME_MEMBERS,
  WORLD_PLACES,
  readCrowd,
  readHallOfFame,
} from "@o27/core";
import type { Crowd, HallOfFameLine } from "@o27/core";
import { freshHeroNews } from "@o27/core/hero-news";
import type { HeroNews } from "@o27/core/hero-news";
import { isRecord, unreadable } from "./db";
import type { DbClient, DbResult } from "./db";
import { heroNewsOf } from "./heroNews";
import { withShields } from "./withShields";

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
  const start = Date.parse(row.debut);
  if (id === null || seed === null || Number.isNaN(start)) return null;
  return { id, start, seed };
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

/**
 * Une minute : une seule lecture de la foule d'un monde par minute, quel que soit le nombre de
 * joueurs de ce monde.
 */
const CROWD_MS = 60_000;
/** Une instance garde la foule de quelques mondes au plus : la mémoire reste bornée (règle B-14). */
const CROWD_WORLDS = 8;
export const HALL_OF_FAME_MS = 60_000;

export interface CrowdCache {
  /**
   * La foule du monde de ce joueur : vitrines des humains et prises dans les gisements. La base
   * dit le monde ; deux mondes ne se voient jamais. Elle porte aussi le Hall of Fame des saisons
   * passées, le même pour tous.
   */
  readonly read: (season: number, playerId: string, must?: boolean) => Promise<Crowd>;
  readonly tryWorld: (season: number, world: number) => Promise<Crowd | null>;
  /** Oublie la foule : la prochaine visite la relira (un chef élu, une guerre déclarée). */
  readonly forget: () => void;
}

interface Kept {
  readonly at: number;
  readonly found: Readonly<Record<string, unknown>>;
  readonly news: readonly HeroNews[];
}

/** Le monde d'un joueur dans la saison, tel que la base le dit ; `null` (et le journal) sinon. */
async function worldOf(
  db: DbClient,
  season: number,
  playerId: string,
  log: (error: unknown) => void,
): Promise<number | null> {
  const { data, error } = await db.rpc("monde_de", { p_saison: season, p_joueur: playerId });
  if (error !== null) {
    log(error);
    return null;
  }
  const world = typeof data === "string" ? Number(data) : data;
  if (typeof world !== "number" || !Number.isSafeInteger(world) || world < 1) {
    log(unreadable("monde_de"));
    return null;
  }
  return world;
}

/**
 * Le Hall of Fame des saisons passées, relu au plus une fois par période. Une panne va au journal
 * et garde le dernier connu jusqu'à la période suivante : la visite ne l'attend jamais deux fois.
 */
function createFameKeeper(
  db: DbClient,
  clock: () => number,
  log: (error: unknown) => void,
): () => Promise<readonly HallOfFameLine[] | null> {
  let lines: readonly HallOfFameLine[] | null = null;
  let readAt: number | null = null;
  return async () => {
    const now = clock();
    if (readAt !== null && now - readAt < HALL_OF_FAME_MS) return lines;
    readAt = now;
    const { data, error } = await db.rpc("lire_palmares", {
      p_limite: HALL_OF_FAME_LINES,
      p_membres: HALL_OF_FAME_MEMBERS,
    });
    const read = error === null ? readHallOfFame(data) : null;
    if (error !== null) log(error);
    else if (read === null) log(unreadable("lire_palmares"));
    else lines = read;
    return lines;
  };
}

function crowdAt({ found, news }: Kept, now: number): Crowd {
  const crowd = withShields(readCrowd(found), found.gardes, now);
  const heroNews = freshHeroNews(news, now);
  return heroNews.length === 0 ? crowd : { ...crowd, heroNews };
}

export function createCrowdCache(
  db: DbClient,
  clock: () => number,
  log: (error: unknown) => void,
): CrowdCache {
  const kept = new Map<string, Kept>();
  const fame = createFameKeeper(db, clock, log);
  const keep = (key: string, value: Kept): void => {
    kept.delete(key);
    kept.set(key, value);
    for (const oldest of kept.keys()) {
      if (kept.size <= CROWD_WORLDS) break;
      kept.delete(oldest);
    }
  };
  const tryWorld = async (season: number, world: number): Promise<Crowd | null> => {
    const now = clock();
    const key = `${String(season)}/${String(world)}`;
    const known = kept.get(key);
    if (known !== undefined && now - known.at < CROWD_MS) return crowdAt(known, now);
    const [{ data, error }, news] = await Promise.all([
      db.rpc("lire_foule_du_monde", {
        p_saison: season,
        p_monde: world,
        p_taille: WORLD_PLACES,
        p_prises: CROWD_MAX_TAKEN,
      }),
      heroNewsOf({ db, log }, season, world),
    ]);
    if (error !== null || !isRecord(data) || !Array.isArray(data.cards)) {
      log(error ?? unreadable("lire_foule_du_monde"));
      return null;
    }
    const fresh = { at: now, found: data, news };
    keep(key, fresh);
    return crowdAt(fresh, now);
  };
  return {
    async read(season, playerId, must = false) {
      const world = await worldOf(db, season, playerId, log);
      const found = world === null ? null : await tryWorld(season, world);
      if (found === null && must) throw unreadable("lire_foule_du_monde");
      const crowd = found ?? readCrowd([]);
      // Le Hall of Fame ne part qu'avec une visite, jamais avec une partie qu'on fige.
      const hallOfFame = await fame();
      return hallOfFame === null ? crowd : { ...crowd, hallOfFame };
    },
    tryWorld,
    forget: () => {
      kept.clear();
    },
  };
}
