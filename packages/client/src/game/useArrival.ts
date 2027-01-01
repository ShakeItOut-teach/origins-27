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
import { deviceShelf } from "./shelf";
import type { GuideDeskView } from "./guideDesk";
import { noteGesture } from "./gestures";
import { nearestPigment, takePigment } from "./pigment";
import type { GameStore } from "./store";
import { meet, newTab, readTabsMet, readTabsTold, saveTabsMet, shownTabs } from "./tabsMet";
import type { Place, Rubric, Tab } from "./tabs";
import { tutorialOf } from "./tutorial";
import type { Running } from "./tutorial";
import { tutorialTabs } from "./tutorialMarks";
import { useWelcome } from "./useWelcome";
import type { WelcomeView } from "./useWelcome";

export interface ArrivalInput {
  readonly state: PlayerState;
  readonly store: Pick<GameStore, "send" | "isReady">;
  /** Les onglets ouverts par la table de déblocage. */
  readonly open: readonly Tab[];
  readonly here: Place;
  /** La teinte que la cellule a déjà : le pigment proposé d'office en est le plus proche. */
  readonly hue: number;
  readonly go: (tab: Tab, rubric: Rubric) => void;
  readonly guide: Pick<GuideDeskView, "on" | "tabs">;
  /** L'horloge injectée (F-18) : le temps passé sur chaque écran de l'arrivée (C-17). */
  readonly clock: () => number;
}

export interface ArrivalView {
  /** L'arrivée couvre l'écran : une partie neuve, pas encore née. */
  readonly covered: boolean;
  readonly busy: boolean;
  readonly welcome: WelcomeView;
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
  readonly guided?: boolean;
}

export function arrivalTabs(
  open: readonly Tab[],
  met: readonly Tab[] | null,
  { need = [], told = [], covered = false, guided = false }: TabsAsk = {},
): { readonly bar: readonly Tab[]; readonly fresh: Tab | null } {
  if (met === null) return { bar: open, fresh: null };
  return {
    bar: guided
      ? open.filter((tab) => met.includes(tab) || need.includes(tab))
      : shownTabs(open, met, need, told),
    fresh: covered || guided ? null : newTab(open, met, told),
  };
}

export function useArrival(input: ArrivalInput): ArrivalView {
  const { state, store, open, guide } = input;
  const guided = guide.on;
  const ready = store.isReady();
  // Une partie neuve s'ouvre sur l'arrivée ; « Naître » la lève et fait naître la cellule.
  const [cover, setCover] = useState(() => needsArrival(state));
  const [newborn, setNewborn] = useState(false);
  const welcome = useWelcome(state);
  const covered = cover && needsArrival(state);
  const here = covered ? null : input.here.tab;
  const [met, setMet] = useState<readonly Tab[] | null>(null);
  // La mémoire de l'arrivée se lit une seule fois, au premier rendu (F-16).
  const [remembered] = useState(() => readArrivalSteps(deviceShelf()));
  const memory = useRef(remembered);

  // Les onglets vus se lisent une fois la partie arrivée : une partie neuve n'en a vu aucun.
  useEffect(() => {
    if (!ready || met !== null) return;
    const seen = readTabsMet(deviceShelf(), open, needsArrival(state));
    if (seen.length > 0) saveTabsMet(deviceShelf(), seen);
    setMet(seen);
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

  const next = arrivalTabs(open, met, { covered, guided }).fresh;
  const [told, setTold] = useState(() => ({ at: next, tabs: readTabsTold(deviceShelf()) }));
  if (told.at !== next) setTold({ at: next, tabs: readTabsTold(deviceShelf()) });
  const { fresh } = arrivalTabs(open, met, { covered, guided, told: told.tabs });

  const suggested = nearestPigment(input.hue);
  return {
    covered,
    busy: covered || welcome.due || guided,
    welcome,
    newborn,
    bar: (running) =>
      arrivalTabs(open, met, {
        need: guided
          ? guide.tabs
          : running === null
            ? []
            : tutorialTabs(tutorialOf(running.id).steps),
        told: told.tabs,
        guided,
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
        welcome.born();
        input.go("cell", "slide");
      },
      clock: input.clock,
    },
  };
}
