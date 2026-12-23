/**
 * L'arrivée, les vingt premières minutes (lot 5 de la refonte v3, ADR 0147). Des fonctions pures,
 * testées : quand l'arrivée se montre, et ce que l'on compte (règle C-17). Ce que montrent ses
 * écrans est dans `arrivalScreen.ts`, chargé avec eux. Aucune règle de jeu.
 */
import type { ArrivalPace, ArrivalStep, Gesture } from "@o27/data";
import type { PlayerState } from "@o27/core";
import { isRecord } from "./read";
import { readJson, writeJson } from "./shelf";
import type { Shelf } from "./shelf";
import { TABS_MET_KEY, TABS_TOLD_KEY } from "./tabsMet";
import { tutorialGoal } from "./tutorialGoals";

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

/** L'allure d'un pas d'écran (l'objectif, la naissance) : moins de 5 s, jusqu'à 30 s, au-delà. */
export function screenPace(ms: number): ArrivalPace {
  if (ms < 5_000) return "Fast";
  return ms <= 30_000 ? "Slow" : "Late";
}

/** Le geste compté pour un pas atteint, à son allure. */
export function stepGesture(step: ArrivalStep, pace: ArrivalPace): Gesture {
  return `arrive${step}${pace}`;
}

/**
 * Le geste d'un écran de l'arrivée, d'après l'horloge injectée (F-18), lue quand il s'est montré
 * (`since`) et quand il est quitté (`now`).
 */
export function screenGesture(step: "Apex" | "Born", since: number, now: number): Gesture {
  return stepGesture(step, screenPace(now - since));
}

/**
 * Les pas de jeu qui suivent la naissance, et ce qui dit, dans l'état, qu'ils sont faits : les
 * mêmes buts que les tutos (Héros, Bâtir, Chasser), pour que la mesure et le tuto comptent la même
 * chose. La carte compte la première récolte sur la carte, pas l'expédition envoyée (ADR 0147).
 */
export const PLAY_STEPS: readonly (readonly [ArrivalStep, (state: PlayerState) => boolean])[] = [
  ["Chests", (state) => tutorialGoal("Heroes", state) === true],
  ["Cell", (state) => state.counters.harvests > 0],
  ["Build", (state) => tutorialGoal("Build", state) === true],
  ["Map", (state) => state.counters.mapHarvests > 0],
  ["Hunt", (state) => tutorialGoal("Hunt", state) === true],
];

/** Où l'appareil retient les pas de l'arrivée : l'instant de la naissance et les pas comptés. */
export const ARRIVAL_STEPS_KEY = "o27.arrivee.v1";

/** Ce que l'appareil retient de l'arrivée. */
export interface ArrivalMemory {
  /** L'instant de la naissance (horloge du jeu) ; `null` : né avant cette mesure. */
  readonly bornAt: number | null;
  readonly counted: readonly ArrivalStep[];
}

const NOTHING: ArrivalMemory = { bornAt: null, counted: [] };

/** Ce que l'appareil retient ; rien ou illisible : né avant la mesure, rien à compter. */
export function readArrivalSteps(shelf: Shelf | null): ArrivalMemory {
  const saved = readJson(shelf, ARRIVAL_STEPS_KEY);
  if (!isRecord(saved)) return NOTHING;
  const stored: unknown[] = Array.isArray(saved.counted) ? saved.counted : [];
  const counted = PLAY_STEPS.map(([step]) => step).filter((step) => stored.includes(step));
  return { bornAt: typeof saved.bornAt === "number" ? saved.bornAt : null, counted };
}

/** Garde ce que l'appareil retient ; un appareil qui refuse d'écrire ne bloque rien. */
export function saveArrivalSteps(shelf: Shelf | null, memory: ArrivalMemory): void {
  writeJson(shelf, ARRIVAL_STEPS_KEY, memory);
}

/**
 * La partie change sur cet appareil (retour par le lien de l'e-mail, nouvelle partie, compte
 * effacé, essai recommencé) : il oublie l'arrivée et les onglets vus. Une partie neuve voit ses
 * onglets paraître un à un ; une partie reprise retrouve tous les siens (`readTabsMet`).
 */
export function forgetArrival(storage: Pick<Storage, "removeItem">): void {
  try {
    storage.removeItem(ARRIVAL_STEPS_KEY);
    storage.removeItem(TABS_MET_KEY);
    storage.removeItem(TABS_TOLD_KEY);
  } catch {
    // Un stockage bloqué : rien à oublier.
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
