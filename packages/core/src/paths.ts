/**
 * Les 27 chemins, la fourche du souffle (spécification `docs/specs/2026-12-06-les-27-chemins-design.md`,
 * ADR 0069) : choisir sa branche, sans retour ; ce qu'elle change ; le contre entre branches.
 *
 * La fourche n'est pas encore ouverte : son ordre attend dans `UNOPENED_ORDERS` (ADR 0077) et le
 * moteur le refuse à tous. Seuls les robots et les tests jouent les fourches en avance, avec
 * `preview` (jamais le serveur, jamais l'appareil).
 *
 * Aucun tirage dans un combat (règle B-25) : le contre est un pourcentage fixe. La branche d'un
 * organisme simulé vient de la graine du monde, par une suite à elle, qui ne déplace aucun autre
 * tirage (noms, sortes, teintes, tempéraments, caractères).
 */
import { BALANCE, PATH_FORKS, PATH_IDS, UNLOCKS, UNOPENED_ORDERS } from "@o27/data";
import type { OrderType, PathFork, PathId, StatId, TroopId } from "@o27/data";
import { humansBySlot } from "./crowd";
import { cellRng } from "./rival-draws";
import { seasonDay } from "./unlock";
import type { OrderErrorCode, PathChoices, PlayerState, Step } from "./types";

const RULES = BALANCE.paths;

/** Les branches d'un adversaire à chaque fourche ; `null` : pas encore choisie, ou pas visible. */
export type FoePaths = Readonly<Record<PathFork, PathId | null>>;

/** Un adversaire qui n'a rien choisi : une proie, un voisin de la goutte, un joueur du début. */
export const NO_PATHS: FoePaths = { breath: null };

/** Ce que le serveur ne passe jamais : jouer les fourches avant que la table ne les ouvre. */
export interface PreviewContext {
  /** Robots et tests seulement : ouvre les ordres de `UNOPENED_ORDERS`, au palier de leur contenu. */
  readonly preview?: boolean;
}

/** Un ordre pas encore dans la table, ouvert en avance pour les robots et les tests. */
export function previewed(type: OrderType, context?: PreviewContext): boolean {
  return context?.preview === true && UNOPENED_ORDERS.includes(type);
}

/** Aucune branche choisie : une partie neuve, ou d'avant les 27 chemins. */
export function noChoices(): PathChoices {
  return { breath: null };
}

/** La fourche d'une branche. */
export function forkOf(path: PathId): PathFork {
  return RULES.branches[path].fork;
}

const TROOP_PATH = new Map<TroopId, PathId>(
  PATH_IDS.map((path) => [RULES.branches[path].troop, path] as const),
);

/** Les troupes de branche : elles ne naissent que pour qui a pris leur branche. */
export const PATH_TROOPS: readonly TroopId[] = [...TROOP_PATH.keys()];

/** La branche qui ouvre cette cellule fille ; `null` pour une cellule à gènes ou de rang 1. */
export function pathOf(troop: TroopId): PathId | null {
  return TROOP_PATH.get(troop) ?? null;
}

/** Les branches du joueur, fourche par fourche. */
export function chosenPaths(state: PlayerState): FoePaths {
  return { breath: state.paths.breath?.path ?? null };
}

/** Le jour où une fourche s'ouvre : celui de son palier dans la table de déblocage. */
export function forkDay(fork: PathFork): number {
  return UNLOCKS.find((unlock) => unlock.tier === RULES.forks[fork].tier)?.minDay ?? 1;
}

/**
 * Prendre une branche, pour toute la saison. Refusé avant le palier de sa fourche, avant le
 * choix de la fourche précédente, et après un premier choix à cette fourche.
 */
export function choosePath(state: PlayerState, path: PathId): Step | { error: OrderErrorCode } {
  const fork = forkOf(path);
  if (state.tier < RULES.forks[fork].tier) return { error: "locked" };
  if (state.paths[fork] !== null) return { error: "alreadyChosen" };
  const earlier = PATH_FORKS.slice(0, PATH_FORKS.indexOf(fork));
  if (earlier.some((before) => state.paths[before] === null)) return { error: "locked" };
  return {
    state: { ...state, paths: { ...state.paths, [fork]: { path, at: state.now } } },
    events: [{ type: "pathChosen", at: state.now, fork, path }],
  };
}

/** Le joueur peut-il avoir cette cellule fille ? Une troupe de branche demande sa branche. */
export function pathAllows(state: PlayerState, troop: TroopId): boolean {
  const path = pathOf(troop);
  return path === null || state.paths[forkOf(path)]?.path === path;
}

/** Ce qu'il faut répondre à qui demande une cellule fille qu'il ne peut pas faire naître. */
export function troopRefusal(state: PlayerState, troop: TroopId): OrderErrorCode {
  const path = pathOf(troop);
  if (path === null) return "geneMissing";
  // Une autre branche prise à cette fourche : celle-ci est fermée pour la saison.
  return state.paths[forkOf(path)] === null ? "locked" : "pathClosed";
}

/**
 * Une cellule fille apparaît-elle dans le Centrosome ? À son palier ; et, pour une troupe de
 * branche, seulement si le joueur a pris sa branche : une branche fermée n'existe plus à l'écran.
 */
export function troopShown(state: PlayerState, troop: TroopId): boolean {
  return BALANCE.troops[troop].tier <= state.tier && pathAllows(state, troop);
}

/** Ce que les branches prises ajoutent à une statistique, en pourcentage, selon la zone du joueur. */
export function pathPercent(state: PlayerState, stat: StatId): number {
  let total = 0;
  for (const fork of PATH_FORKS) {
    const chosen = state.paths[fork];
    if (chosen === null) continue;
    const effect = RULES.branches[chosen.path].effect;
    if (effect.stat === stat) total += effect.percent + effect.perZonePercent * state.zone;
  }
  return total;
}

/**
 * Les nombres à mettre dans le texte d'une branche (`path.<branche>.effect`) : son bonus, et ce
 * qu'elle gagne ou perd par zone, toujours en valeur absolue (le texte dit « de plus » ou « de
 * moins »).
 */
export function pathEffectWords(path: PathId): {
  readonly percent: number;
  readonly perZone: number;
} {
  const effect = RULES.branches[path].effect;
  return { percent: effect.percent, perZone: Math.abs(effect.perZonePercent) };
}

/** Le joueur ne perd-il rien sans air (zone anoxique, crise anoxique) ? */
export function anoxiaProof(state: PlayerState): boolean {
  return PATH_FORKS.some((fork) => {
    const chosen = state.paths[fork];
    return chosen !== null && RULES.branches[chosen.path].anoxiaProof;
  });
}

/**
 * Le contre de branche d'une cellule fille contre un adversaire, en pourcentage : plus fort
 * contre la branche que la sienne bat, moins contre celle qui la bat, 100 pour la même.
 * `null` : pas de contre (cellule à gènes, ou adversaire sans branche à cette fourche) ; c'est
 * alors la sorte de proie qui compte. Jamais les deux à la fois.
 */
export function counterPercent(troop: TroopId, foe: FoePaths): number | null {
  const path = pathOf(troop);
  if (path === null) return null;
  const fork = forkOf(path);
  const theirs = foe[fork];
  if (theirs === null) return null;
  const cycle = RULES.forks[fork].cycle;
  const index = cycle.indexOf(path);
  if (cycle[(index + 1) % cycle.length] === theirs) return RULES.counter.strongPercent;
  if (cycle[(index + cycle.length - 1) % cycle.length] === theirs) return RULES.counter.weakPercent;
  return 100;
}

/** Le sel de la suite des branches des organismes simulés (une ligne que nulle case n'atteint). */
const PATH_ROW = 0x6b2d;

/**
 * Les branches d'un organisme de l'océan, tirées une fois par place dans une suite à elles.
 * Chacune ne se voit qu'à partir du jour de sa fourche.
 */
export function organismPaths(worldSeed: number, slot: number, day: number): FoePaths {
  const rng = cellRng(worldSeed, slot, PATH_ROW);
  const breath = RULES.forks.breath.cycle[rng.int(RULES.forks.breath.cycle.length)] ?? null;
  return { breath: day >= forkDay("breath") ? breath : null };
}

/**
 * Les branches d'un organisme de l'océan à cet instant. Un voisin de la goutte n'en a pas ; un
 * humain non plus ici : les siennes viennent de sa vraie partie, dans un duel (`versus.ts`).
 */
export function rivalPaths(state: PlayerState, rivalId: string, at: number): FoePaths {
  const ocean = /^o:(\d{1,4})$/.exec(rivalId);
  if (ocean === null) return NO_PATHS;
  const slot = Number(ocean[1]);
  if (humansBySlot(state).has(slot)) return NO_PATHS;
  return organismPaths(state.worldSeed, slot, seasonDay(state, at));
}
