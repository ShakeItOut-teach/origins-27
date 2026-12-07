/**
 * Les 27 chemins dans la sauvegarde : les branches prises, et les troupes de branche. Le souffle
 * est arrivé avec la version 16 de l'état, la perception avec la 17, le corps avec la 18. Une
 * sauvegarde sans branche s'écrit comme avant : rien n'y ajoute ni `paths`, ni fourche encore
 * ouverte, ni troupe de branche à zéro, pour que les anciennes sauvegardes se relisent et se
 * réécrivent à l'identique. Comme pour tout le reste, une forme inattendue est refusée (règle
 * B-20).
 */
import { PATH_FORKS, PATH_IDS, TROOP_IDS } from "@o27/data";
import type { PathFork, TroopId } from "@o27/data";
import { forkOf, noChoices, PATH_TROOPS } from "./paths";
import type { HumanIntel, PathChoice, PathChoices, PlayerState } from "./types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

/**
 * Des cellules filles, dans l'ordre de la liste : une troupe de branche à zéro n'est pas écrite
 * (une partie sans branche n'en a jamais eu).
 */
export function writeTroops(counts: Readonly<Record<TroopId, number>>): Record<string, number> {
  return Object.fromEntries(
    TROOP_IDS.flatMap((id) =>
      counts[id] === 0 && PATH_TROOPS.includes(id) ? [] : [[id, counts[id]] as const],
    ),
  );
}

function writeIntel(intel: HumanIntel): unknown {
  return {
    at: intel.at,
    level: intel.level,
    total: intel.total,
    sugar: intel.sugar,
    bricks: intel.bricks,
    proteins: intel.proteins,
    defense: intel.defense,
    troopsLow: intel.troopsLow,
    troopsHigh: intel.troopsHigh,
    troops: intel.troops === null ? null : writeTroops(intel.troops),
    shieldUntil: intel.shieldUntil,
  };
}

/** Ce que le joueur sait des autres humains, rangé par place. */
export function writeIntels(intel: Readonly<Record<string, HumanIntel>>): Record<string, unknown> {
  return Object.fromEntries(
    Object.keys(intel)
      .sort()
      .flatMap((id) => {
        const entry = intel[id];
        return entry === undefined ? [] : [[id, writeIntel(entry)]];
      }),
  );
}

/** Les branches prises, fourche tranchée par fourche tranchée ; rien tant qu'il n'y en a aucune. */
export function writePaths(state: PlayerState): { paths?: Partial<PathChoices> } {
  const chosen = PATH_FORKS.flatMap((fork) => {
    const choice = state.paths[fork];
    return choice === null ? [] : [[fork, { path: choice.path, at: choice.at }] as const];
  });
  return chosen.length === 0 ? {} : { paths: Object.fromEntries(chosen) };
}

/** La version de l'état où chaque fourche est arrivée : avant, elle ne peut pas y être écrite. */
const FORK_SINCE: Readonly<Record<PathFork, number>> = { breath: 16, sense: 17, body: 18 };

/** Une branche, rangée sous sa propre fourche : une autre n'a pas pu y être choisie. */
function readChoice(fork: PathFork, value: unknown): PathChoice | null {
  if (value === null || value === undefined) return null;
  const path = isRecord(value) ? PATH_IDS.find((id) => id === value.path) : undefined;
  if (!isRecord(value) || path === undefined || forkOf(path) !== fork || !isCount(value.at)) {
    throw new TypeError("sauvegarde invalide : branche");
  }
  return { path, at: value.at };
}

/** Les branches prises ; une sauvegarde d'avant les 27 chemins (version 16) n'en a aucune. */
export function readPaths(raw: Readonly<Record<string, unknown>>): { paths: PathChoices } {
  const value = raw.paths;
  const version = typeof raw.version === "number" ? raw.version : 0;
  if (version < FORK_SINCE.breath || value === undefined) return { paths: noChoices() };
  if (!isRecord(value)) throw new TypeError("sauvegarde invalide : branches");
  // Une fourche que ce moteur ne connaît pas, ou qui n'existait pas encore dans cette version :
  // la partie vient d'ailleurs, on ne l'ignore pas.
  const forks: readonly string[] = PATH_FORKS.filter((fork) => FORK_SINCE[fork] <= version);
  if (Object.keys(value).some((fork) => !forks.includes(fork))) {
    throw new TypeError("sauvegarde invalide : fourche");
  }
  const paths = Object.fromEntries(
    PATH_FORKS.map((fork) => [fork, readChoice(fork, value[fork])]),
  ) as PathChoices;
  // Les fourches se tranchent dans l'ordre : une branche après une fourche laissée ouverte est
  // impossible.
  const open = PATH_FORKS.findIndex((fork) => paths[fork] === null);
  if (open >= 0 && PATH_FORKS.slice(open).some((fork) => paths[fork] !== null)) {
    throw new TypeError("sauvegarde invalide : fourches dans le désordre");
  }
  return { paths };
}
