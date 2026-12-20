/**
 * L'arrivée, les vingt premières minutes (lot 5 de la refonte v3, ADR 0147). Des fonctions pures,
 * testées : quand l'arrivée se montre, et ce que l'on compte (règle C-17). Ce que montrent ses
 * écrans est dans `arrivalScreen.ts`, chargé avec eux. Aucune règle de jeu.
 */
import { HEROES } from "@o27/data";
import type { ArrivalPace, ArrivalStep, Gesture } from "@o27/data";
import type { PlayerState } from "@o27/core";

/**
 * L'arrivée se montre à une partie neuve : aucun pigment pris, aucune récolte. Un joueur né avant
 * les pigments (ADR 0075) a déjà récolté ; il ne la revoit pas.
 */
export function needsArrival(state: Pick<PlayerState, "pigment" | "counters">): boolean {
  return state.pigment === null && state.counters.harvests === 0;
}

/** L'allure d'un pas de jeu, depuis la naissance : moins de 5 min, jusqu'à 20 min, au-delà. */
export function playPace(ms: number): ArrivalPace {
  if (ms < 5 * 60_000) return "Fast";
  return ms <= 20 * 60_000 ? "Slow" : "Late";
}

/** Le geste compté pour un pas atteint, à son allure. */
export function stepGesture(step: ArrivalStep, pace: ArrivalPace): Gesture {
  return `arrive${step}${pace}`;
}

/** Les pas de jeu qui suivent la naissance, et ce qui dit, dans l'état, qu'ils sont faits. */
export const PLAY_STEPS: readonly (readonly [ArrivalStep, (state: PlayerState) => boolean])[] = [
  ["Chests", (state) => state.heroes.arrival < HEROES.arrivalChests],
  ["Cell", (state) => state.counters.harvests > 0],
  ["Build", (state) => state.counters.organellesBuilt > 0 || state.construction !== null],
  ["Map", (state) => state.counters.mapHarvests > 0],
  ["Hunt", (state) => state.hunt !== null || state.counters.huntsWon > 0],
];

/** Où l'appareil retient l'arrivée : l'instant de la naissance et les pas déjà comptés. */
export const ARRIVAL_KEY = "o27.arrivee.v1";

/** Ce que l'appareil retient de l'arrivée. */
export interface ArrivalMemory {
  /** L'instant de la naissance (horloge du jeu) ; `null` : né avant cette mesure. */
  readonly bornAt: number | null;
  readonly counted: readonly ArrivalStep[];
}

type Shelf = Pick<Storage, "getItem" | "setItem">;

/** Ce que l'appareil retient ; rien ou illisible : né avant la mesure, rien à compter. */
export function readArrival(storage: Shelf): ArrivalMemory {
  try {
    const saved: unknown = JSON.parse(storage.getItem(ARRIVAL_KEY) ?? "null");
    if (typeof saved !== "object" || saved === null) return { bornAt: null, counted: [] };
    const record = saved as { bornAt?: unknown; counted?: unknown };
    const counted = Array.isArray(record.counted)
      ? PLAY_STEPS.map(([step]) => step).filter((step) =>
          (record.counted as unknown[]).includes(step),
        )
      : [];
    return { bornAt: typeof record.bornAt === "number" ? record.bornAt : null, counted };
  } catch {
    return { bornAt: null, counted: [] };
  }
}

/** Garde ce que l'appareil retient ; un appareil qui refuse d'écrire ne bloque rien. */
export function saveArrival(storage: Shelf, memory: ArrivalMemory): void {
  try {
    storage.setItem(ARRIVAL_KEY, JSON.stringify(memory));
  } catch {
    // Le stockage bloqué ou plein : la mesure se perd, le jeu continue.
  }
}

/**
 * Les pas de jeu faits depuis la dernière fois, avec leurs gestes, et la mémoire d'après. Rien
 * n'est compté pour un joueur né avant cette mesure.
 */
export function newSteps(
  memory: ArrivalMemory,
  state: PlayerState,
): { readonly memory: ArrivalMemory; readonly gestures: readonly Gesture[] } {
  const bornAt = memory.bornAt;
  if (bornAt === null) return { memory, gestures: [] };
  const reached = PLAY_STEPS.filter(
    ([step, done]) => !memory.counted.includes(step) && done(state),
  ).map(([step]) => step);
  if (reached.length === 0) return { memory, gestures: [] };
  const pace = playPace(state.now - bornAt);
  return {
    memory: { bornAt, counted: [...memory.counted, ...reached] },
    gestures: reached.map((step) => stepGesture(step, pace)),
  };
}
