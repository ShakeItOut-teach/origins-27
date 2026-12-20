/**
 * L'arrivée branchée sur l'écran (ADR 0147) : les onglets qui apparaissent un à un, et la mesure
 * de chaque pas après la naissance (C-17). Tout ce qui décide est dans `arrival.ts` et
 * `tabsMet.ts`, testé ; ce hook lit et garde ce que retient l'appareil.
 */
import type { PlayerState } from "@o27/core";
import { HEROES } from "@o27/data";
import type { PigmentId } from "@o27/data";
import { useEffect, useRef, useState } from "react";
import { PLAY_STEPS, needsArrival, newSteps, readArrival, saveArrival } from "./arrival";
import { noteGesture } from "./gestures";
import { nearestPigment, takePigment } from "./pigment";
import type { GameStore } from "./store";
import { meet, newTab, readTabsMet, saveTabsMet, shownTabs } from "./tabsMet";
import { HOMES } from "./tabs";
import type { Rubric, Tab } from "./tabs";
import { tutorialOf } from "./tutorial";
import type { Running } from "./tutorial";
import { tutorialTabs } from "./tutorialMarks";

export interface ArrivalInput {
  readonly state: PlayerState;
  readonly store: Pick<GameStore, "send" | "isReady">;
  /** Les onglets ouverts par la table de déblocage. */
  readonly open: readonly Tab[];
  /** L'onglet ouvert. */
  readonly here: Tab;
  /** La teinte que la cellule a déjà : le pigment proposé d'office en est le plus proche. */
  readonly hue: number;
  /** Ouvre un onglet : la cellule née, le joueur va aux coffres d'arrivée, dans Héros. */
  readonly go: (tab: Tab, rubric: Rubric) => void;
}

export interface ArrivalView {
  /** L'arrivée couvre l'écran : une partie neuve, pas encore née. */
  readonly covered: boolean;
  /** La cellule vient de naître : elle part d'un point et prend sa place. */
  readonly newborn: boolean;
  readonly suggested: PigmentId;
  /** Les onglets à montrer dans la barre, et ceux où mène le tuto en cours (`running`). */
  readonly bar: (running: Running | null) => readonly Tab[];
  /** L'onglet nouveau, à annoncer ; `null` : aucun. */
  readonly fresh: Tab | null;
  /** « Naître » touché : la cellule naît de ce pigment, la mesure des pas commence. */
  readonly born: (pigment: PigmentId) => void;
}

export function useArrival(input: ArrivalInput): ArrivalView {
  const { state, store, open } = input;
  const ready = store.isReady();
  // Une partie neuve s'ouvre sur l'arrivée ; « Naître » la lève et fait naître la cellule.
  const [cover, setCover] = useState(() => needsArrival(state));
  const [newborn, setNewborn] = useState(false);
  const covered = cover && needsArrival(state);
  const here = covered ? null : input.here;
  const [met, setMet] = useState<readonly Tab[] | null>(null);
  // La mémoire de l'arrivée se lit une seule fois, au premier rendu (F-16).
  const [remembered] = useState(() => readArrival(window.localStorage));
  const memory = useRef(remembered);

  // Les onglets vus se lisent une fois la partie arrivée : une partie neuve n'en a vu aucun.
  useEffect(() => {
    if (!ready || met !== null) return;
    setMet(readTabsMet(window.localStorage, open, needsArrival(state)));
  }, [ready, met, open, state]);

  // L'onglet ouvert rejoint ceux qu'on a vus.
  useEffect(() => {
    if (met === null || here === null || met.includes(here)) return;
    const next = meet(met, here);
    saveTabsMet(window.localStorage, next);
    setMet(next);
  }, [met, here]);

  // Chaque pas fait après la naissance est compté une fois, avec son allure.
  useEffect(() => {
    if (memory.current.counted.length === PLAY_STEPS.length) return;
    const step = newSteps(memory.current, state);
    if (step.memory === memory.current) return;
    memory.current = step.memory;
    saveArrival(window.localStorage, step.memory);
    for (const gesture of step.gestures) noteGesture(gesture);
  }, [state]);

  // Les coffres d'arrivée d'abord : les autres onglets se montrent une fois le premier ouvert.
  const hold = state.heroes.arrival === HEROES.arrivalChests;
  const suggested = nearestPigment(input.hue);
  return {
    covered,
    newborn,
    suggested,
    bar: (running) => {
      if (met === null) return open;
      return shownTabs(
        open,
        met,
        hold,
        running === null ? [] : tutorialTabs(tutorialOf(running.id).steps),
      );
    },
    fresh: met === null ? null : newTab(open, met, hold),
    born: (pigment) => {
      takePigment(store.send, pigment, { birth: true, suggested });
      memory.current = { bornAt: state.now, counted: [] };
      saveArrival(window.localStorage, memory.current);
      setCover(false);
      setNewborn(true);
      input.go("heroes", HOMES.heroes);
    },
  };
}
