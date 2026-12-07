/**
 * Les tutos branchés sur l'écran (ADR 0068). Tout ce qui décide est dans `tutorialRun.ts` et
 * `tutorial.ts`, testé ; ce hook ne fait que lire l'écran (où est le repère, une fiche est-elle
 * ouverte, où est tombé le toucher) et compter les gestes. Il ne bloque aucun toucher : il écoute.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { currentStep, readTutorialMemory, ringTarget, saveTutorialMemory } from "./tutorial";
import { MARK_SELECTORS, isAtPlace, placeSelector } from "./tutorialMarks";
import {
  advance,
  bandOf,
  closeKnow,
  helpGestures,
  openSession,
  placeChanged,
  ringFrom,
  sameRing,
  screenFree,
  skip,
  startFromHelp,
  startable,
  tapped,
} from "./tutorialRun";
import { noteGesture } from "./gestures";
import { claimReward, rewardDue, shownReward } from "./tutorialReward";
import type { TutorialReward } from "./tutorialReward";
import type { Band, Move, Ring, Scene, TutorialSession } from "./tutorialRun";
import type { Place, TabsContext } from "./tabs";
import type { OrderResult, PlayerState } from "@o27/core";
import type { Order, TutorialId, TutorialMark } from "@o27/data";

export interface TutorialInput {
  readonly state: PlayerState;
  /** Envoie un ordre : la récompense d'un tuto fini (ADR 0070). */
  readonly send: (order: Order) => OrderResult;
  readonly here: Place;
  readonly tabs: TabsContext;
  /** Rien d'autre ne demande l'attention (page de titre, résumé du retour, page ouverte). */
  readonly free: boolean;
  /** Le choix d'une mutation est ouvert. */
  readonly choosing: boolean;
}

export interface TutorialView {
  readonly session: TutorialSession;
  readonly band: Band | null;
  readonly ring: Ring | null;
  readonly skip: () => void;
  readonly gotIt: () => void;
  /** « Commencer » ou « Rejouer », depuis le « ? ». */
  readonly start: (id: TutorialId) => void;
  /** Le « ? » s'ouvre : compté. */
  readonly helpOpened: () => void;
  /** La récompense du tuto que raconte « À savoir », s'il en a reçu une. */
  readonly reward: TutorialReward | null;
}

/** Le premier élément visible qui répond au sélecteur. */
function shown(selector: string): Element | null {
  for (const element of document.querySelectorAll(selector)) {
    if (element.getClientRects().length > 0) return element;
  }
  return null;
}

const markShown = (mark: TutorialMark): boolean => shown(MARK_SELECTORS[mark]) !== null;

const veilOpen = (): boolean => document.querySelector(".veil") !== null;

function sceneOf(input: TutorialInput): Scene {
  return {
    tier: input.state.tier,
    now: input.state.now,
    isAt: (place) => isAtPlace(input.here, place),
    free: screenFree({ free: input.free, choosing: input.choosing, veilOpen: veilOpen() }),
    canStart: (tutorial) =>
      startable(tutorial, { tabs: input.tabs, choosing: input.choosing, shown: markShown }),
  };
}

/** Un onglet d'une rangée horizontale : sa liste est plus large que haute. */
function inRow(element: Element): boolean {
  const list = element.closest('[role="tablist"]')?.getBoundingClientRect();
  return list !== undefined && list.width > list.height;
}

function ringOf(session: TutorialSession, input: TutorialInput): Ring | null {
  const running = session.running;
  if (running === null) return null;
  const step = currentStep(running, (place) => isAtPlace(input.here, place));
  const target = step === null ? null : ringTarget(step.step, markShown);
  if (target === null) return null;
  const selector =
    target.kind === "mark" ? MARK_SELECTORS[target.mark] : placeSelector(input.here, target.place);
  const element = shown(selector);
  if (element === null) return null;
  return ringFrom({
    box: element.getBoundingClientRect(),
    room: window.innerWidth,
    row: inRow(element),
    plate: element.closest(".lens") !== null,
    hidden: veilOpen() && element.closest(".veil") === null,
  });
}

export function useTutorial(input: TutorialInput): TutorialView {
  const [session, setSession] = useState(() =>
    openSession(readTutorialMemory(window.localStorage, input.state.tier), input.state.now),
  );
  const [ring, setRing] = useState<Ring | null>(null);
  const [reward, setReward] = useState<TutorialReward | null>(null);
  const current = useRef(session);
  const latest = useRef(input);
  latest.current = input;

  const apply = useCallback((move: Move) => {
    if (move.session === current.current) return;
    const due = rewardDue(current.current, move.session);
    current.current = move.session;
    setSession(move.session);
    for (const gesture of move.gestures) noteGesture(gesture);
    if (move.save) saveTutorialMemory(window.localStorage, move.session.memory);
    const got = due === null ? null : claimReward(due, latest.current.send);
    if (got !== null) noteGesture("tutoReward");
    if (due !== null) setReward(got);
  }, []);

  // À chaque rendu : un tuto commence, ou celui en cours se termine.
  useEffect(() => {
    apply(advance(current.current, sceneOf(latest.current)));
  });

  // Changer d'onglet ou de rubrique est un geste.
  const { tab, rubric } = input.here;
  useEffect(() => {
    apply({
      session: placeChanged(current.current, latest.current.state.now),
      gestures: [],
      save: false,
    });
  }, [apply, tab, rubric]);

  // Les touchers : on lit où le doigt est tombé, `tapped` décide.
  useEffect(() => {
    const onClick = (event: MouseEvent): void => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const tap = {
        inKnow: target.closest("[data-tuto-know]") !== null,
        hits: (mark: TutorialMark) => target.closest(MARK_SELECTORS[mark]) !== null,
      };
      apply(tapped(current.current, tap, sceneOf(latest.current)));
    };
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
    };
  }, [apply]);

  // L'anneau suit l'élément visé : il bouge, s'ouvre, se ferme avec l'écran.
  const running = session.running;
  useEffect(() => {
    const follow = (): void => {
      const next = ringOf(current.current, latest.current);
      setRing((previous) => (sameRing(previous, next) ? previous : next));
    };
    follow();
    if (running === null) return;
    const timer = window.setInterval(follow, 250);
    return () => {
      window.clearInterval(timer);
    };
  }, [running]);

  return {
    session,
    band: bandOf(session, (place) => isAtPlace(input.here, place)),
    ring,
    skip: () => {
      apply(skip(current.current, sceneOf(latest.current)));
    },
    gotIt: () => {
      apply(closeKnow(current.current, latest.current.state.now));
    },
    start: (id) => {
      apply(startFromHelp(current.current, id, latest.current.state.now));
    },
    helpOpened: () => {
      for (const gesture of helpGestures(current.current)) noteGesture(gesture);
    },
    reward: shownReward(reward, session),
  };
}
