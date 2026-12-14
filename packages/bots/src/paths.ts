/**
 * Les robots et les 27 chemins (RJ-04, RJ-07, RJ-08) : quelle branche ils prennent à chaque fourche, et
 * quelles cellules de branche ils font naître. Les fourches ne sont pas ouvertes en ligne : un
 * robot ne les joue qu'avec l'aperçu (`paths: true`), que le serveur ne passe jamais. Sans lui,
 * rien ne change.
 */
import { BALANCE, PATH_FORKS } from "@o27/data";
import type { Order, PathFork, PathId, TroopId } from "@o27/data";
import { forkBranches, troopUnlocked } from "@o27/core";
import type { PlayerState } from "@o27/core";

/**
 * La branche d'un robot à une fourche : un chiffre de sa graine en base 3, un par fourche (le
 * souffle d'abord, puis la perception, puis le corps). Des graines qui se suivent prennent ainsi
 * les branches à tour de rôle, et les graines 0 à 26 font les 27 espèces, une chacune.
 */
export function robotPath(seed: number, fork: PathFork): PathId {
  const choices = forkBranches(fork);
  const digit = Math.floor(seed / choices.length ** PATH_FORKS.indexOf(fork)) % choices.length;
  const fallback = choices[0];
  if (fallback === undefined) throw new Error(`fourche sans branche : ${fork}`);
  return choices[digit] ?? fallback;
}

/**
 * L'aperçu d'un robot : rien (le jeu en ligne), toutes les fourches (`true`), ou seulement
 * celles d'une liste, pour mesurer une fourche à la fois.
 */
export type PathPreview = boolean | readonly PathFork[];

/** Le robot joue-t-il les fourches en avance ? */
export function previews(preview: PathPreview | undefined): boolean {
  return preview === true || Array.isArray(preview);
}

/** Le choix à faire maintenant : la première fourche ouverte que le robot n'a pas tranchée. */
export function pathOrder(
  state: PlayerState,
  seed: number,
  preview: PathPreview | undefined,
): Order | null {
  if (!previews(preview)) return null;
  const forks: readonly PathFork[] = Array.isArray(preview) ? preview : PATH_FORKS;
  const fork = PATH_FORKS.find((entry) => state.paths[entry] === null);
  if (fork === undefined || !forks.includes(fork)) return null;
  if (state.tier < BALANCE.paths.forks[fork].tier) return null;
  return { type: "choosePath", path: robotPath(seed, fork) };
}

/** Le rang (l'entretien) des cellules de branche d'une fourche ; elles l'ont toutes. */
function forkRank(fork: PathFork): number {
  const [first] = forkBranches(fork);
  if (first === undefined) throw new Error(`fourche sans branche : ${fork}`);
  return BALANCE.troops[BALANCE.paths.branches[first].troop].upkeep;
}

/**
 * Les rangs des naissances qu'une cellule de branche remplace : le sien ; à partir de la
 * perception, aussi celui de la fourche d'avant (rang 2 pour la perception, rang 3 pour le corps),
 * jamais plus bas (spécification des 27 chemins, partie 9). Du jour 9 au jour 13, la cellule de
 * la perception est la seule de rang 3 : sans cela, le robot n'en ferait jamais naître. Au corps,
 * la même règle : sa cellule prend aussi la place d'une naissance de rang 3.
 */
function replacedRanks(fork: PathFork): readonly number[] {
  const before = PATH_FORKS[PATH_FORKS.indexOf(fork) - 1];
  return before === undefined ? [forkRank(fork)] : [forkRank(fork), forkRank(before)];
}

/**
 * La cellule à faire naître : la cellule d'une de ses branches à la place de celle qu'il aurait
 * choisie, tant qu'il en a moins que de celle-ci : une naissance sur deux (spécification des 27
 * chemins, partie 9). Le corps passe avant la perception, qui passe avant le souffle : chaque
 * cellule est d'un rang plus haut que la précédente.
 * Au souffle, seulement à la place d'une cellule du même rang, comme RJ-04 l'a mesuré.
 * Depuis le lot 3, les rangs 3 à 5 s'ouvrent par la recherche, souvent avant la branche : la plus
 * haute branche prise prend aussi la place d'une naissance de rang plus haut que le sien.
 */
export function withPathTroop(state: PlayerState, troop: TroopId): TroopId {
  const upkeep = BALANCE.troops[troop].upkeep;
  let highest = true;
  for (const fork of [...PATH_FORKS].reverse()) {
    const mine = state.paths[fork];
    if (mine === null) continue;
    const own = BALANCE.paths.branches[mine.path].troop;
    const replaces = replacedRanks(fork).includes(upkeep) || (highest && upkeep > forkRank(fork));
    highest = false;
    if (replaces && troopUnlocked(state, own) && state.troops[own] < state.troops[troop]) {
      return own;
    }
  }
  return troop;
}
