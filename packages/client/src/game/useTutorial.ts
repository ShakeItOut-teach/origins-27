/**
 * Les tutos branchés sur l'écran (ADR 0068). Tout ce qui décide est dans `tutorialRun.ts` et
 * `tutorial.ts`, testé ; ce hook ne fait que lire l'écran (où est le repère, une fiche est-elle
 * ouverte, où est tombé le toucher) et compter les gestes. Il ne bloque aucun toucher : il écoute.
 */
import { openTier } from "@o27/core";
import { useCallback, useEffect, useRef, useState } from "react";
import { currentStep, readTutorialMemory, ringTarget, saveTutorialMemory } from "./tutorial";
import { tutorialGoal, tutorialTimely } from "./tutorialGoals";
import { MARK_SELECTORS, SHOWN_TOGETHER, isAtPlace, placeSelector } from "./tutorialMarks";
import { revealTarget, roomOnScreen } from "./tutorialReveal";
import { moveAlso, moveFrame } from "./tutorialFrame";
import { OFF_LOOKS, isAside, isOff, setAside } from "./tutorialAside";
import type { Asides } from "./tutorialAside";
import {
  advance,
  bandOf,
  closeKnow,
  happened,
  leaveGestures,
  learn,
  helpGestures,
  openSession,
  placeChanged,
  ringFrom,
  sameRing,
  screenFree,
  skip,
  startable,
  startFromHelp,
  tapped,
} from "./tutorialRun";
import { noteGesture } from "./gestures";
import { panelOpen } from "./screenBusy";
import { claimReward, rewardDue, shownReward } from "./tutorialReward";
import { quietMove } from "./tutorialQuiet";
import { canSkipAll, refuseAll, seasonMove, skipAll } from "./tutorialSeason";
import type { TutorialReward } from "./tutorialReward";
import type { Band, Move, Ring, Scene, TutorialSession } from "./tutorialRun";
import type { Place, TabsContext } from "./tabs";
import type { PlayerState } from "@o27/core";
import type { GameStore } from "./store";
import type { TutorialId, TutorialMark } from "@o27/data";

export interface TutorialInput {
  readonly state: PlayerState;
  /**
   * Le jeu : il envoie les ordres (la récompense d'un tuto fini, ADR 0070) et dit si la partie
   * du serveur est arrivée (avant, la saison affichée n'est pas celle du joueur, QV-19).
   */
  readonly store: Pick<GameStore, "send" | "isReady" | "onEvents">;
  readonly here: Place;
  readonly tabs: TabsContext;
  /** Rien d'autre ne demande l'attention (page de titre, résumé du retour, page ouverte). */
  readonly free: boolean;
  readonly announcing: boolean;
}

export interface TutorialView {
  readonly session: TutorialSession;
  readonly band: Band | null;
  readonly ring: Ring | null;
  readonly skip: () => void;
  /** « J'ai déjà joué » (QV-19), seulement pendant un tuto fini une saison d'avant. */
  readonly skipAll: (() => void) | null;
  readonly refuseAll: (refused?: boolean) => void;
  readonly gotIt: () => void;
  /** « Commencer » ou « Rejouer », depuis l'aide. */
  readonly start: (id: TutorialId) => void;
  /** L'aide s'ouvre : compté. */
  readonly helpOpened: () => void;
  readonly reward: TutorialReward | null;
  readonly learned: (id: TutorialId) => void;
  readonly left: (id: TutorialId) => void;
}

const onScreen = (element: Element): boolean => element.getClientRects().length > 0;

/** Le premier élément visible qui répond au sélecteur. */
function shown(selector: string): Element | null {
  for (const element of document.querySelectorAll(selector)) {
    if (onScreen(element)) return element;
  }
  return null;
}

const markShown = (mark: TutorialMark): boolean => shown(MARK_SELECTORS[mark]) !== null;

/** Les éléments déjà ramenés dans la vue de leur fiche. */
const revealed = new WeakSet();

const veilOpen = (): boolean => document.querySelector(".veil") !== null;

function sceneOf(input: TutorialInput, asides: Asides): Scene {
  return {
    tier: openTier(input.state),
    now: input.state.now,
    isAt: (place) => isAtPlace(input.here, place),
    free: screenFree({
      free: input.free,
      announcing: input.announcing,
      veilOpen: panelOpen(document),
    }),
    canStart: (tutorial) =>
      !isAside(asides, tutorial.id, input.state.now) &&
      tutorialTimely(tutorial.id, input.state) &&
      startable(tutorial, { tabs: input.tabs, shown: markShown }),
    achieved: (id) => tutorialGoal(id, input.state),
  };
}

/** L'élément que montre le tuto en cours, à l'écran et pas sous une fiche, et sa place. */
function targetOf(
  session: TutorialSession,
  input: TutorialInput,
): { readonly element: Element; readonly also: readonly Element[]; readonly ring: Ring } | null {
  const running = session.running;
  if (running === null) return null;
  const step = currentStep(running, (place) => isAtPlace(input.here, place));
  const target = step === null ? null : ringTarget(step.step, markShown);
  if (target === null) return null;
  const selector =
    target.kind === "mark" ? MARK_SELECTORS[target.mark] : placeSelector(input.here, target.place);
  const element = shown(selector);
  if (element === null) return null;
  const ring = ringFrom({
    box: element.getBoundingClientRect(),
    hidden: veilOpen() && element.closest(".veil") === null,
    inRail: element.closest(".info-rail") !== null,
  });
  if (ring === null) return null;
  if (revealTarget(element, revealed, roomOnScreen)) {
    noteGesture("tutoScrolled");
  }
  const together = target.kind === "mark" && SHOWN_TOGETHER.has(target.mark);
  const all = together ? [...document.querySelectorAll(selector)] : [];
  return { element, also: all.filter((one) => one !== element && onScreen(one)), ring };
}

/** Les touchers : on lit où le doigt est tombé, `tapped` décide. */
function useTaps(
  apply: (move: Move) => void,
  current: { readonly current: TutorialSession },
  latest: { readonly current: TutorialInput },
  asides: Asides,
): void {
  useEffect(() => {
    let covered = false;
    const onPress = (): void => {
      covered = panelOpen(document);
    };
    const onClick = (event: MouseEvent): void => {
      const held = covered || panelOpen(document);
      covered = false;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const tap = {
        inKnow: target.closest("[data-tuto-know]") !== null,
        veilOpen: held,
        hits: (mark: TutorialMark) => target.closest(MARK_SELECTORS[mark]) !== null,
      };
      apply(tapped(current.current, tap, sceneOf(latest.current, asides)));
    };
    document.addEventListener("pointerdown", onPress, true);
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("pointerdown", onPress, true);
      document.removeEventListener("click", onClick, true);
    };
  }, [apply, current, latest, asides]);
}

/**
 * Le cadre est posé sur l'élément visé lui-même (ADR 0092) : il défile et bouge avec lui, sans
 * rien recalculer. On ne fait que chercher, de temps en temps, quel élément montrer (l'écran
 * change : un onglet, une fiche) et poser ou retirer sa marque.
 */
function useRing(
  running: TutorialSession["running"],
  current: { readonly current: TutorialSession },
  latest: { readonly current: TutorialInput },
  blocked: () => void,
): Ring | null {
  const [ring, setRing] = useState<Ring | null>(null);
  useEffect(() => {
    let framed: Element | null = null;
    let also: ReadonlySet<Element> = new Set();
    let off = 0;
    const follow = (): void => {
      const target = targetOf(current.current, latest.current);
      off = target !== null && isOff(target.element) ? off + 1 : 0;
      if (off === OFF_LOOKS) blocked();
      moveFrame(
        framed,
        target === null
          ? null
          : { element: target.element, position: getComputedStyle(target.element).position },
      );
      framed = target?.element ?? null;
      also = moveAlso(also, target?.also ?? []);
      const next = target?.ring ?? null;
      setRing((previous) => (sameRing(previous, next) ? previous : next));
    };
    follow();
    const timer = running === null ? null : window.setInterval(follow, 250);
    return () => {
      if (timer !== null) window.clearInterval(timer);
      moveFrame(framed, null);
      moveAlso(also, []);
    };
  }, [running, current, latest, blocked]);
  return ring;
}

const noteLeft = (id: TutorialId): void => {
  for (const gesture of leaveGestures(id)) noteGesture(gesture);
};

function useLearned(apply: (move: Move) => void, current: { readonly current: TutorialSession }) {
  return useCallback(
    (id: TutorialId): void => {
      apply(learn(current.current, id));
    },
    [apply, current],
  );
}

function useHappened(
  apply: (move: Move) => void,
  current: { readonly current: TutorialSession },
  latest: { readonly current: TutorialInput },
  onEvents: TutorialInput["store"]["onEvents"],
): void {
  useEffect(
    () =>
      onEvents((events) => {
        apply(happened(current.current, events, latest.current.state.now));
      }),
    [apply, current, latest, onEvents],
  );
}

function useBlocked(
  apply: (move: Move) => void,
  current: { readonly current: TutorialSession },
  latest: { readonly current: TutorialInput },
  asides: Asides,
): () => void {
  return useCallback(() => {
    apply(setAside(current.current, asides, latest.current.state.now));
  }, [apply, current, latest, asides]);
}

export function useTutorial(input: TutorialInput): TutorialView {
  const [session, setSession] = useState(() =>
    openSession(readTutorialMemory(window.localStorage, openTier(input.state)), input.state.now),
  );
  const [reward, setReward] = useState<TutorialReward | null>(null);
  const current = useRef(session);
  const latest = useRef(input);
  latest.current = input;
  const [asides] = useState<Asides>(() => new Map());

  const apply = useCallback((move: Move) => {
    if (move.session === current.current) return;
    const due = move.claim ?? rewardDue(current.current, move.session);
    current.current = move.session;
    setSession(move.session);
    for (const gesture of move.gestures) noteGesture(gesture);
    if (move.save) saveTutorialMemory(window.localStorage, move.session.memory);
    const got = due === null ? null : claimReward(due, latest.current.store.send);
    if (got !== null) noteGesture("tutoReward");
    if (due !== null || move.session.running !== null) setReward(got);
  }, []);

  useEffect(() => {
    apply(
      seasonMove(current.current, {
        free: latest.current.free && latest.current.store.isReady(),
        state: latest.current.state,
      }),
    );
    const scene = sceneOf(latest.current, asides);
    const free = scene.free && latest.current.store.isReady();
    const quiet = quietMove(current.current, { free, state: latest.current.state });
    if (quiet.claim === undefined) current.current = quiet.session;
    else apply(quiet);
    apply(advance(current.current, scene));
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

  useHappened(apply, current, latest, input.store.onEvents);
  useTaps(apply, current, latest, asides);
  const ring = useRing(
    session.running,
    current,
    latest,
    useBlocked(apply, current, latest, asides),
  );

  return {
    session,
    band: bandOf(session, (place) => isAtPlace(input.here, place)),
    ring,
    skip: () => {
      apply(skip(current.current, sceneOf(latest.current, asides)));
    },
    skipAll: canSkipAll(session)
      ? () => {
          apply(skipAll(current.current, latest.current.state.now));
        }
      : null,
    refuseAll: (refused) => {
      apply(refuseAll(current.current, latest.current.state.now, refused));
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
    learned: useLearned(apply, current),
    left: noteLeft,
  };
}
