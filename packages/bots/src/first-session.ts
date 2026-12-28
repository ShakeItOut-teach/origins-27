/**
 * Le joueur de la première session (demande du propriétaire du 19/12/2026 : « les 20 mins du
 * debut doivent etre fluides ») : il fait ce que l'écran lui montre, rien de plus. Il ouvre ses
 * dix coffres d'arrivée d'abord (ADR 0147), bâtit le prochain pas, choisit ses gènes dès qu'il le peut, reçoit les récompenses des tutos qu'il vient
 * de faire, ouvre ses coffres et touche « Finir » tant qu'il lui reste de l'heure offerte. Il ne chasse pas et ne fait pas naître de cellules : le prochain
 * pas ne l'y mène pas.
 *
 * Il mesure ce que les robots de `simulate.ts` ne voient pas : là-bas, toucher la cellule compte
 * comme « faire quelque chose », même quand l'ATP ne sert à rien. Ici, on regarde quand le Noyau
 * monte, et combien de temps la cellule reste sans chantier.
 */
import {
  MICRO,
  advance,
  applyOrder,
  createPlayer,
  organelleOpen,
  levelCost,
  placeOffer,
  plannedLevel,
  questReady,
  rankResearchOffer,
  visiblePlaces,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { HEROES, ORGANELLE_IDS, elementTier } from "@o27/data";
import type { Order, TutorialId } from "@o27/data";
import { genesToChoose } from "./genes";
import { boostTarget } from "./habits";
import { isGathering } from "./groups";

const SEASON_START = 1_800_000_000_000;

export interface FirstSessionOptions {
  readonly seed: number;
  readonly worldSeed: number;
  readonly slot: number;
  /** Durée jouée, en secondes. */
  readonly seconds: number;
  /**
   * Il envoie aussi ses filaments sur la carte, comme l'a fait le propriétaire : les lieux des
   * deux premières bandes (débris à 30 s, amas à 3 min), du côté de ce qui manque le plus au
   * prochain rang du Noyau. Faux : la seule production de la cellule.
   */
  readonly harvests: boolean;
  /** Touchers par seconde quand l'ATP manque au prochain rang du Noyau (et avant le palier 1). */
  readonly tapsWhenShort: number;
  readonly finishes: boolean;
}

/**
 * Les pas de l'arrivée (ADR 0147), à la seconde où le joueur les fait, comptée depuis sa
 * naissance ; `null` : pas fait pendant la session. Pas tout à fait ceux que mesure l'interface
 * (`arrival.ts` du client, C-17) : la cellule, le chantier et la carte se comptent pareil ; mais
 * le robot attend les dix coffres ouverts (l'interface, le premier) et la chasse ouverte par la
 * table de déblocage (l'interface, la première chasse lancée ou gagnée).
 */
export interface ArrivalSeconds {
  /** Les dix coffres d'arrivée ouverts (l'interface compte dès le premier). */
  readonly chests: number | null;
  /** Le premier toucher sur la cellule. */
  readonly cell: number | null;
  /** Le premier chantier. */
  readonly build: number | null;
  /** La première récolte sur la carte. */
  readonly map: number | null;
  /** La chasse ouverte par la table de déblocage (l'interface compte la première chasse lancée). */
  readonly hunt: number | null;
}

export interface FirstSessionReport {
  readonly arrival: ArrivalSeconds;
  /** Seconde où la Fabrique est bâtie (son niveau 1 atteint). */
  readonly fabriqueSeconds: number | null;
  /** Sucre et briques en réserve quand la Fabrique est bâtie, en unités entières. */
  readonly fabriqueStock: { readonly sugar: number; readonly bricks: number } | null;
  /** Seconde où part le chantier de chaque rang du Noyau : l'index 0 est le rang 2. */
  readonly nucleusSeconds: readonly number[];
  /** Plus longue période sans chantier dans la cellule, sur les vingt premières minutes. */
  readonly longestWithoutWorkSeconds: number;
  /** Plus longue période sans chantier ni filament dehors, sur les vingt premières minutes. */
  readonly longestIdleSeconds: number;
  readonly rankOrganellesSeconds: number | null;
}

/** Les vingt premières minutes, celles que mesure le rapport. */
export const FIRST_MINUTES_SECONDS = 20 * 60;

/**
 * Le prochain pas, tel que le montre l'écran (`packages/client/src/game/slideSteps.ts`,
 * `nextStep`, recopié ici parce qu'un robot ne lit pas l'interface) : parmi les organites que le
 * moteur accepterait de bâtir ou de monter, le plus bas d'abord ; à égalité, l'ordre de la table.
 */
export function nextStepOrder(state: PlayerState): Order | null {
  let best: Order | null = null;
  let bestLevel = Number.POSITIVE_INFINITY;
  for (const id of ORGANELLE_IDS) {
    if (!organelleOpen(state, id)) continue;
    const order: Order = { type: state.organelles[id] === 0 ? "build" : "upgrade", organelle: id };
    if (!applyOrder(state, order, state.now).ok) continue;
    const planned = plannedLevel(state, id);
    if (planned < bestLevel) {
      best = order;
      bestLevel = planned;
    }
  }
  return best;
}

/** Ce qui manque au prochain rang du Noyau, en part de son prix : sucre et briques. */
function nucleusLack(state: PlayerState): { readonly sugar: number; readonly bricks: number } {
  const price = levelCost(state, "nucleus", plannedLevel(state, "nucleus") + 1);
  const lack = (have: number, need: number): number => (need <= 0 ? 0 : (need - have) / need);
  return {
    sugar: lack(state.resources.sugar, price.sugar),
    bricks: lack(state.resources.bricks, price.bricks),
  };
}

/** Les tutos du chemin, et ce qui les termine : le joueur reçoit sa récompense aussitôt. */
export const TUTORIALS_DONE: readonly [TutorialId, (state: PlayerState) => boolean][] = [
  ["Heroes", (state) => state.heroes.arrival === 0],
  ["Harvest", (state) => state.tier >= 1],
  ["Build", (state) => state.counters.organellesBuilt >= 1],
  ["BuildQueue", (state) => state.buildQueue.length > 0],
  ["Mutate", (state) => state.mutations.length > 0],
  ["Bricks", (state) => state.organelles.ribosome >= 1],
  ["Nucleus", (state) => plannedLevel(state, "nucleus") >= 2],
  ["Expedition", (state) => state.counters.mapHarvests >= 1],
];

type Send = (order: Order) => boolean;

/** Ce qu'il ramasse sans réfléchir : les récompenses des tutos faits, les coffres, ses gènes. */
function collect(state: PlayerState, send: Send): void {
  for (const [tutorial, done] of TUTORIALS_DONE) {
    if (done(state)) send({ type: "claimTutorial", tutorial });
  }
  (state.quests?.items ?? []).forEach((quest, index) => {
    if (questReady(quest)) send({ type: "claimQuest", index });
  });
  if (state.chests.length > 0) send({ type: "openReward", index: 0 });
  const genes = genesToChoose(state);
  if (genes !== null) send(genes);
}

/** Le lieu où il envoie son filament : le plus proche, du côté de ce qui manque au Noyau. */
function harvestTarget(state: PlayerState, now: number): string | undefined {
  if (state.tier < 3 || isGathering(state)) return undefined;
  const lack = nucleusLack(state);
  const kind = lack.sugar > lack.bricks ? "sugarCluster" : "debris";
  return visiblePlaces(state.worldSeed, state.slot).find(
    (place) =>
      place.kind === kind &&
      place.band <= 1 &&
      (state.placeReadyAt[place.id] ?? 0) <= now &&
      placeOffer(place).energy <= state.energy,
  )?.id;
}

/** Les attentes en cours et les plus longues, sur les vingt premières minutes. */
interface Waits {
  withoutWork: number;
  idle: number;
  longestWithoutWork: number;
  longestIdle: number;
}

function countWaits(waits: Waits, state: PlayerState, second: number, finished: boolean): void {
  const working = finished || state.construction !== null;
  waits.withoutWork = working ? 0 : waits.withoutWork + 1;
  waits.idle = working || isGathering(state) ? 0 : waits.idle + 1;
  // Avant le palier 1, aucun chantier n'est encore possible : ces secondes ne comptent pas.
  if (second > FIRST_MINUTES_SECONDS || state.tier < 1) return;
  waits.longestWithoutWork = Math.max(waits.longestWithoutWork, waits.withoutWork);
  waits.longestIdle = Math.max(waits.longestIdle, waits.idle);
}

/** Le palier qui ouvre la chasse, lu dans la table de déblocage. */
const HUNT_TIER = elementTier("hunt");

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

/** Les pas de l'arrivée faits à cette seconde : chacun ne se note qu'une fois. */
function noteArrival(seen: Mutable<ArrivalSeconds>, state: PlayerState, second: number): void {
  const done: Readonly<Record<keyof ArrivalSeconds, boolean>> = {
    chests: state.heroes.arrival === 0,
    cell: state.counters.harvests > 0,
    build: state.counters.organellesBuilt > 0 || state.construction !== null,
    map: state.counters.mapHarvests > 0,
    hunt: state.tier >= HUNT_TIER,
  };
  for (const key of Object.keys(done) as (keyof ArrivalSeconds)[]) {
    if (done[key] && seen[key] === null) seen[key] = second;
  }
}

export function noteNucleus(seconds: number[], state: PlayerState, second: number): void {
  const work = state.construction;
  if (work?.organelle === "nucleus" && work.toLevel === seconds.length + 2) seconds.push(second);
}

/** Fait jouer la première session et dit où le joueur a attendu. */
export function playFirstSession(options: FirstSessionOptions): FirstSessionReport {
  let state = createPlayer(options.seed, SEASON_START, SEASON_START, {
    worldSeed: options.worldSeed,
    slot: options.slot,
  });
  let fabriqueSeconds: number | null = null;
  let fabriqueStock: FirstSessionReport["fabriqueStock"] = null;
  const nucleusSeconds: number[] = [];
  let rankOrganellesSeconds: number | null = null;
  const waits: Waits = { withoutWork: 0, idle: 0, longestWithoutWork: 0, longestIdle: 0 };
  const arrival: Mutable<ArrivalSeconds> = {
    chests: null,
    cell: null,
    build: null,
    map: null,
    hunt: null,
  };
  for (let second = 0; second <= options.seconds; second++) {
    const now = SEASON_START + second * 1000;
    const send: Send = (order) => {
      const result = applyOrder(state, order, now);
      if (result.ok) state = result.state;
      return result.ok;
    };
    state = advance(state, now).state;
    if (state.heroes.arrival > 0) send({ type: "openHeroChest", count: HEROES.openAtOnce });
    if (state.tier < 1 || (options.tapsWhenShort > 0 && nucleusLack(state).sugar > 0)) {
      send({ type: "harvest", taps: Math.max(1, options.tapsWhenShort) });
    }
    collect(state, send);
    const step = nextStepOrder(state);
    if (step !== null) send(step);
    noteNucleus(nucleusSeconds, state, second);
    const target = options.finishes ? boostTarget(state, now) : null;
    const finished = target !== null && send({ type: "useBoost", target });
    noteNucleus(nucleusSeconds, state, second);
    const place = options.harvests ? harvestTarget(state, now) : undefined;
    if (place !== undefined) send({ type: "sendExpedition", place });
    if (fabriqueSeconds === null && state.organelles.ribosome >= 1) {
      fabriqueSeconds = second;
      fabriqueStock = {
        sugar: Math.floor(state.resources.sugar / MICRO),
        bricks: Math.floor(state.resources.bricks / MICRO),
      };
    }
    if (rankResearchOffer(state).blocked === null) rankOrganellesSeconds ??= second;
    countWaits(waits, state, second, finished);
    noteArrival(arrival, state, second);
  }
  return {
    arrival,
    fabriqueSeconds,
    fabriqueStock,
    nucleusSeconds,
    longestWithoutWorkSeconds: waits.longestWithoutWork,
    longestIdleSeconds: waits.longestIdle,
    rankOrganellesSeconds,
  };
}
