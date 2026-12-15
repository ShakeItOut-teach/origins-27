/**
 * Ce que la base garde du tournoi des APEX, relu champ par champ (règle C-01) : chaque valeur est
 * vérifiée, puis l'objet est refait avec elles seules. Un champ inconnu ne passe jamais, ni vers
 * le moteur, ni vers l'appareil (règle B-18). Aucune assertion de type.
 */
import { NO_PATHS, partyOf } from "@o27/core";
import type {
  BannerStanding,
  CompanionForm,
  FoePaths,
  TournamentEntry,
  TournamentUnit,
} from "@o27/core";
import {
  APEX_LINEAGES,
  BANNER_IDS,
  GENE_FAMILIES,
  PATH_FORKS,
  PATH_IDS,
  TROOP_IDS,
} from "@o27/data";
import type { ApexLineage, BannerId, GeneFamily, PathFork, PathId } from "@o27/data";
import { isRecord, unreadable } from "./db";

/** Une ligne du classement, telle qu'elle est gardée et lue : ni instant ni entrée. */
export interface StandingView {
  readonly slot: number;
  readonly name: string;
  readonly lineage: ApexLineage;
  readonly banner: BannerId | null;
  readonly human: boolean;
  readonly points: number;
  readonly won: number;
  readonly rank: number;
}

/** Le classement d'un monde, gardé sur sa ligne de `clotures_monde`. */
export interface TournamentStandings {
  /** Les organismes simulés ont joué (moins de 50 humains). */
  readonly simulated: boolean;
  /** Les places des humains du monde : de quoi refaire les mêmes participants à la lecture. */
  readonly humains: readonly number[];
  readonly standings: readonly StandingView[];
  readonly banners: readonly BannerStanding[];
}

/** Le nom d'une espèce : fabriqué par le jeu, jamais plus long. */
const NAME_MAX = 200;

const isCount = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0;

const isLineage = (value: unknown): value is ApexLineage =>
  APEX_LINEAGES.some((lineage) => lineage === value);

const isBanner = (value: unknown): value is BannerId =>
  BANNER_IDS.some((banner) => banner === value);

const isName = (value: unknown): value is string =>
  typeof value === "string" && value.length <= NAME_MAX;

const isPercent = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

/** Toutes les clés de l'objet sont dans la liste. */
const onlyKeys = (value: Readonly<Record<string, unknown>>, keys: readonly string[]): boolean =>
  Object.keys(value).every((key) => keys.includes(key));

/** Chaque élément d'une liste, relu ; `null` si ce n'est pas une liste ou si l'un est abîmé. */
function readList<T>(value: unknown, read: (one: unknown) => T | null): T[] | null {
  if (!Array.isArray(value)) return null;
  const list: T[] = [];
  for (const one of value) {
    const item = read(one);
    if (item === null) return null;
    list.push(item);
  }
  return list;
}

/**
 * Ses cellules : des sortes connues, chacune un nombre. Une sorte absente compte zéro : une
 * entrée écrite avant l'arrivée d'une sorte nouvelle se relit toujours (règle B-20).
 */
function readParty(value: unknown): TournamentEntry["troops"] | null {
  if (!isRecord(value) || !onlyKeys(value, TROOP_IDS)) return null;
  const party = partyOf();
  for (const id of TROOP_IDS) {
    const count = value[id];
    if (count === undefined) continue;
    if (!isCount(count)) return null;
    party[id] = count;
  }
  return party;
}

/** Ses branches : des fourches connues, chacune une branche connue ou nulle ; absente, nulle. */
function readPaths(value: unknown): FoePaths | null {
  if (!isRecord(value) || !onlyKeys(value, PATH_FORKS)) return null;
  const paths: Record<PathFork, PathId | null> = { ...NO_PATHS };
  for (const fork of PATH_FORKS) {
    const path = value[fork];
    if (path === undefined || path === null) continue;
    const known = PATH_IDS.find((one) => one === path);
    if (known === undefined) return null;
    paths[fork] = known;
  }
  return paths;
}

function readUnit(value: unknown): TournamentUnit | null {
  if (!isRecord(value)) return null;
  const { attack, defense } = value;
  return isCount(attack) && isCount(defense) ? { attack, defense } : null;
}

type Identity = Pick<
  TournamentEntry,
  "slot" | "name" | "lineage" | "banner" | "human" | "landedAt"
>;
type Army = Omit<TournamentEntry, keyof Identity>;

/** Son identité : sa place, son espèce, sa lignée, sa bannière, sa sortie des eaux. */
function readIdentity(value: Readonly<Record<string, unknown>>): Identity | null {
  const { slot, name, lineage, banner, human, landedAt } = value;
  if (
    !isCount(slot) ||
    !isName(name) ||
    !isLineage(lineage) ||
    !(banner === null || isBanner(banner)) ||
    typeof human !== "boolean" ||
    !isCount(landedAt)
  ) {
    return null;
  }
  return { slot, name, lineage, banner, human, landedAt };
}

const isFamily = (value: unknown): value is GeneFamily =>
  GENE_FAMILIES.some((family) => family === value);

/** La forme du héros, pour le dessiner (ADR 0116) ; `null` si elle est abîmée. */
function readHeroForm(value: unknown): CompanionForm | null {
  if (!isRecord(value)) return null;
  const { stage, family, second, pure } = value;
  if (
    !(stage === 0 || stage === 1 || stage === 2) ||
    !(family === null || isFamily(family)) ||
    !(second === null || isFamily(second)) ||
    typeof pure !== "boolean"
  ) {
    return null;
  }
  return { stage, family, second, pure };
}

/**
 * Son héros et sa forme ; `null` si l'un est abîmé. Sans héros, une forme ne passe pas ; une
 * entrée d'avant n'a pas de forme (règle B-20).
 */
function readHero(
  value: Readonly<Record<string, unknown>>,
): Pick<Army, "hero" | "heroForm"> | null {
  if (value.hero === null) return { hero: null };
  const hero = readUnit(value.hero);
  if (hero === null) return null;
  if (value.heroForm === undefined) return { hero };
  const heroForm = readHeroForm(value.heroForm);
  return heroForm === null ? null : { hero, heroForm };
}

/** Son armée : ses cellules, ses branches, ses bonus, sa membrane, son unité APEX et son héros. */
function readArmy(value: Readonly<Record<string, unknown>>): Army | null {
  const { attackPercent, defensePercent, lossesPercent, wall } = value;
  const troops = readParty(value.troops);
  const paths = readPaths(value.paths);
  const apex = readUnit(value.apex);
  const hero = readHero(value);
  if (
    troops === null ||
    paths === null ||
    apex === null ||
    hero === null ||
    !isPercent(attackPercent) ||
    !isPercent(defensePercent) ||
    !isPercent(lossesPercent) ||
    !isCount(wall)
  ) {
    return null;
  }
  return { troops, paths, attackPercent, defensePercent, lossesPercent, wall, apex, ...hero };
}

/**
 * Une entrée du tournoi, telle que le serveur l'a écrite (`tournamentEntry`), vérifiée champ par
 * champ puis refaite avant d'être jouée (règle C-01) ; `null` si elle est abîmée.
 */
export function readEntry(value: unknown): TournamentEntry | null {
  if (!isRecord(value)) return null;
  const identity = readIdentity(value);
  const army = readArmy(value);
  return identity === null || army === null ? null : { ...identity, ...army };
}

/** Les entrées relues de la base ; une entrée nulle (pas APEX) ou abîmée (journalisée) part. */
export function readEntries(rows: readonly unknown[], log: (error: unknown) => void) {
  const entries: TournamentEntry[] = [];
  for (const row of rows) {
    if (row === null || row === undefined) continue;
    const entry = readEntry(row);
    if (entry === null) log(unreadable("tournoi"));
    else entries.push(entry);
  }
  return entries;
}

function readStanding(value: unknown): StandingView | null {
  if (!isRecord(value)) return null;
  const { slot, name, lineage, banner, human, points, won, rank } = value;
  if (
    !isCount(slot) ||
    !isName(name) ||
    !isLineage(lineage) ||
    !(banner === null || isBanner(banner)) ||
    typeof human !== "boolean" ||
    !isCount(points) ||
    !isCount(won) ||
    !isCount(rank)
  ) {
    return null;
  }
  return { slot, name, lineage, banner, human, points, won, rank };
}

function readBannerStanding(value: unknown): BannerStanding | null {
  if (!isRecord(value)) return null;
  const { banner, points, apexes, best, rank } = value;
  if (
    !isBanner(banner) ||
    !isCount(points) ||
    !isCount(apexes) ||
    !isCount(best) ||
    !isCount(rank)
  ) {
    return null;
  }
  return { banner, points, apexes, best, rank };
}

/** Le classement gardé, relu et refait (règle C-01) ; illisible, une erreur. */
export function readStandings(value: unknown): TournamentStandings {
  if (!isRecord(value) || typeof value.simulated !== "boolean") throw unreadable("lire_tournoi");
  const humains = readList(value.humains, (one) => (isCount(one) ? one : null));
  const standings = readList(value.standings, readStanding);
  const banners = readList(value.banners, readBannerStanding);
  if (humains === null || standings === null || banners === null) {
    throw unreadable("lire_tournoi");
  }
  return { simulated: value.simulated, humains, standings, banners };
}
