/**
 * Les tutos branchés sur l'écran (ADR 0068). Tout ce qui décide est dans `tutorialRun.ts` et
 * `tutorial.ts`, testé ; ce hook ne fait que lire l'écran (où est le repère, a-t-il été
 * touché) et compter les gestes. Il ne bloque aucun toucher : il écoute.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { currentStep, readTutorialMemory, ringTarget, saveTutorialMemory } from "./tutorial";
import { MARK_SELECTORS, canTeach, isAtPlace, placeSelector } from "./tutorialMarks";
import { advance, bandOf, closeKnow, openSession, placeChanged, skip, touch } from "./tutorialRun";
import { noteGesture } from "./gestures";
import type { Band, Move, Scene, TutorialSession } from "./tutorialRun";
import type { Place, TabsContext } from "./tabs";
import type { Tutorial, TutorialMark } from "@o27/data";

export interface TutorialInput {
  readonly tier: number;
  readonly now: number;
  readonly here: Place;
  readonly tabs: TabsContext;
  /**
   * Rien d'autre ne demande l'attention : un tuto peut commencer. Une fiche ouverte par-dessus
   * l'écran (un voile) le fait attendre aussi, sauf le choix d'une mutation.
   */
  readonly free: boolean;
  /** Un choix est ouvert (une mutation) : seul un tuto qui commence par le toucher commence. */
  readonly choosing: boolean;
}

/** L'anneau : la place de l'élément visé, et s'il est sur une planche noire. */
export interface Ring {
  readonly top: number;
  readonly left: number;
  readonly width: number;
  readonly height: number;
  /** Un élément sur toute la largeur n'a pas besoin de flèche. */
  readonly wide: boolean;
  readonly plate: boolean;
  /** La largeur de l'écran : la flèche n'en sort pas. */
  readonly room: number;
}

export interface TutorialView {
  readonly session: TutorialSession;
  readonly band: Band | null;
  readonly ring: Ring | null;
  readonly skip: () => void;
  readonly gotIt: () => void;
}

/** Le premier élément visible qui répond au sélecteur. */
function shown(selector: string): Element | null {
  for (const element of document.querySelectorAll(selector)) {
    if (element.getClientRects().length > 0) return element;
  }
  return null;
}

const markShown = (mark: TutorialMark): boolean => shown(MARK_SELECTORS[mark]) !== null;

function sceneOf(input: TutorialInput): Scene {
  return {
    tier: input.tier,
    now: input.now,
    isAt: (place) => isAtPlace(input.here, place),
    free: input.free && (input.choosing || document.querySelector(".veil") === null),
    canStart: (tutorial: Tutorial) => {
      const first = tutorial.steps[0];
      if (first === undefined || !canTeach(tutorial.steps, input.tabs)) return false;
      if ("at" in first) return !input.choosing;
      return ringTarget(first, markShown) !== null;
    },
  };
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
  const box = element.getBoundingClientRect();
  return {
    top: Math.round(box.top),
    left: Math.round(box.left),
    width: Math.round(box.width),
    height: Math.round(box.height),
    wide: box.width > window.innerWidth * 0.6,
    plate: element.closest(".lens") !== null,
    room: window.innerWidth,
  };
}

const sameRing = (a: Ring | null, b: Ring | null): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

export function useTutorial(input: TutorialInput): TutorialView {
  const [session, setSession] = useState(() =>
    openSession(readTutorialMemory(window.localStorage, input.tier), input.now),
  );
  const [ring, setRing] = useState<Ring | null>(null);
  const current = useRef(session);
  const latest = useRef(input);
  latest.current = input;

  const apply = useCallback((move: Move) => {
    if (move.session === current.current) return;
    current.current = move.session;
    setSession(move.session);
    for (const gesture of move.gestures) noteGesture(gesture);
    if (move.save) saveTutorialMemory(window.localStorage, move.session.memory);
  }, []);

  // À chaque rendu : un tuto commence, ou celui en cours se termine.
  useEffect(() => {
    apply(advance(current.current, sceneOf(latest.current)));
  });

  // Changer d'onglet ou de rubrique est un geste.
  const { tab, rubric } = input.here;
  useEffect(() => {
    apply({
      session: placeChanged(current.current, latest.current.now),
      gestures: [],
      save: false,
    });
  }, [apply, tab, rubric]);

  // Les touchers : sur le repère attendu, le tuto avance ; ailleurs, « À savoir » se ferme.
  useEffect(() => {
    const onClick = (event: MouseEvent): void => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const now = latest.current.now;
      if (current.current.know !== null && target.closest("[data-tuto-know]") === null) {
        apply(closeKnow(current.current, now));
      }
      const running = current.current.running;
      if (running === null) return;
      const step = currentStep(running, (place) => isAtPlace(latest.current.here, place));
      if (step === null || !("touch" in step.step)) return;
      if (target.closest(MARK_SELECTORS[step.step.touch]) === null) return;
      apply(touch(current.current, step.step.touch, sceneOf(latest.current)));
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
      apply(closeKnow(current.current, latest.current.now));
    },
  };
}
