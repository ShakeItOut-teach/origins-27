/**
 * L'arrivée branchée sur l'écran (ADR 0147) : les onglets qui apparaissent un à un, et la mesure
 * de chaque pas après la naissance (C-17). Ce qui décide est dans `arrival.ts`, `tabsMet.ts` et
 * `tutorialGoals.ts` (le premier coffre ouvert), testé ; ce hook lit et garde ce que retient
 * l'appareil.
 */
import type { PlayerState } from "@o27/core";
import type { PigmentId } from "@o27/data";
import { useEffect, useRef, useState } from "react";
import { PLAY_STEPS, needsArrival, newSteps, readArrivalSteps, saveArrivalSteps } from "./arrival";
import { deviceShelf } from "./autoHarvestNotice";
import { noteGesture } from "./gestures";
import { nearestPigment, takePigment } from "./pigment";
import type { GameStore } from "./store";
import { meet, newTab, readTabsMet, readTabsTold, saveTabsMet, shownTabs } from "./tabsMet";
import { HOMES, barTab } from "./tabs";
import type { Place, Rubric, Tab } from "./tabs";
import { tutorialOf } from "./tutorial";
import type { Running } from "./tutorial";
import { arrivalChestOpened } from "./tutorialGoals";
import { tutorialTabs } from "./tutorialMarks";

export interface ArrivalInput {
  readonly state: PlayerState;
  readonly store: Pick<GameStore, "send" | "isReady">;
  /** Les onglets ouverts par la table de déblocage. */
  readonly open: readonly Tab[];
  /** La page ouverte : son onglet de la barre rejoint ceux qu'on a vus. */
  readonly here: Place;
  /** La teinte que la cellule a déjà : le pigment proposé d'office en est le plus proche. */
  readonly hue: number;
  /** Ouvre un onglet : la cellule née, le joueur va aux coffres d'arrivée, dans Héros. */
  readonly go: (tab: Tab, rubric: Rubric) => void;
  /** L'horloge injectée (F-18) : le temps passé sur chaque écran de l'arrivée (C-17). */
  readonly clock: () => number;
}

export interface ArrivalView {
  /** L'arrivée couvre l'écran : une partie neuve, pas encore née. */
  readonly covered: boolean;
  /** La cellule vient de naître : elle part d'un point et prend sa place. */
  readonly newborn: boolean;
  /**
   * Ce que l'écran de l'arrivée reçoit : le pigment proposé, « Naître » touché (la cellule naît de
   * ce pigment, la mesure des pas commence), l'horloge injectée pour mesurer chaque écran (F-18).
   */
  readonly screen: {
    readonly suggested: PigmentId;
    readonly onBorn: (pigment: PigmentId) => void;
    readonly clock: () => number;
  };
  /** Les onglets à montrer dans la barre, et ceux où mène le tuto en cours (`running`). */
  readonly bar: (running: Running | null) => readonly Tab[];
  readonly fresh: Tab | null;
}

interface TabsAsk {
  readonly need?: readonly Tab[];
  readonly told?: readonly Tab[];
  readonly covered?: boolean;
}

export function arrivalTabs(
  open: readonly Tab[],
  met: readonly Tab[] | null,
  state: Pick<PlayerState, "heroes">,
  { need = [], told = [], covered = false }: TabsAsk = {},
): { readonly bar: readonly Tab[]; readonly fresh: Tab | null } {
  if (met === null) return { bar: open, fresh: null };
  const hold = !arrivalChestOpened(state);
  return {
    bar: shownTabs(open, met, hold, need, told),
    fresh: covered ? null : newTab(open, met, hold, told),
  };
}

export function useArrival(input: ArrivalInput): ArrivalView {
  const { state, store, open } = input;
  const ready = store.isReady();
  // Une partie neuve s'ouvre sur l'arrivée ; « Naître » la lève et fait naître la cellule.
  const [cover, setCover] = useState(() => needsArrival(state));
  const [newborn, setNewborn] = useState(false);
  const covered = cover && needsArrival(state);
  const here = covered ? null : barTab(input.here);
  const [met, setMet] = useState<readonly Tab[] | null>(null);
  // La mémoire de l'arrivée se lit une seule fois, au premier rendu (F-16).
  const [remembered] = useState(() => readArrivalSteps(deviceShelf()));
  const memory = useRef(remembered);

  // Les onglets vus se lisent une fois la partie arrivée : une partie neuve n'en a vu aucun.
  useEffect(() => {
    if (!ready || met !== null) return;
    setMet(readTabsMet(deviceShelf(), open, needsArrival(state)));
  }, [ready, met, open, state]);

  // L'onglet ouvert rejoint ceux qu'on a vus.
  useEffect(() => {
    if (met === null || here === null || met.includes(here)) return;
    const next = meet(met, here);
    saveTabsMet(deviceShelf(), next);
    setMet(next);
  }, [met, here]);

  // Chaque pas fait après la naissance est compté une fois, avec son allure.
  useEffect(() => {
    if (memory.current.counted.length === PLAY_STEPS.length) return;
    const step = newSteps(memory.current, state);
    if (step.memory === memory.current) return;
    memory.current = step.memory;
    saveArrivalSteps(deviceShelf(), step.memory);
    for (const gesture of step.gestures) noteGesture(gesture);
  }, [state]);

  const next = arrivalTabs(open, met, state, { covered }).fresh;
  const [told, setTold] = useState(() => ({ at: next, tabs: readTabsTold(deviceShelf()) }));
  if (told.at !== next) setTold({ at: next, tabs: readTabsTold(deviceShelf()) });
  const { fresh } = arrivalTabs(open, met, state, { covered, told: told.tabs });

  // Les coffres d'arrivée d'abord : les autres onglets se montrent une fois le premier ouvert.
  const suggested = nearestPigment(input.hue);
  return {
    covered,
    newborn,
    bar: (running) =>
      arrivalTabs(open, met, state, {
        need: running === null ? [] : tutorialTabs(tutorialOf(running.id).steps),
        told: told.tabs,
      }).bar,
    fresh,
    screen: {
      suggested,
      onBorn: (pigment) => {
        takePigment(store.send, pigment, { birth: true, suggested });
        memory.current = { bornAt: state.now, counted: [] };
        saveArrivalSteps(deviceShelf(), memory.current);
        setCover(false);
        setNewborn(true);
        input.go("heroes", HOMES.heroes);
      },
      clock: input.clock,
    },
  };
}
