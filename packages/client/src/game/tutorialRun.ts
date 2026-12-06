/**
 * Un tuto qui se déroule (ADR 0068) : lequel commence, quand il finit, ce qu'on retient et
 * les gestes à compter (règle C-17). Des fonctions pures : l'écran les branche
 * (`useTutorial.ts`) sans rien décider lui-même.
 */
import {
  currentStep,
  firstGestureGesture,
  knowGesture,
  nextTutorial,
  notePlaceReached,
  rememberTutorial,
  skipStepGesture,
  startTutorial,
  stepProgress,
  touchMark,
  tutorialOf,
} from "./tutorial";
import { tutorialChapter } from "@o27/data";
import type { Running, TutorialMemory } from "./tutorial";
import type { Gesture, Tutorial, TutorialId, TutorialMark, TutorialPlace } from "@o27/data";

/** Où en sont les tutos sur cet appareil. */
export interface TutorialSession {
  readonly memory: TutorialMemory;
  readonly running: Running | null;
  /** La fin du dernier tuto, ou l'ouverture du jeu : le suivant attend un peu après. */
  readonly since: number;
  /** « À savoir » montré, et depuis quand. */
  readonly know: { readonly id: TutorialId; readonly shownAt: number } | null;
}

/** Ce que voit le joueur à l'instant. */
export interface Scene {
  readonly tier: number;
  readonly now: number;
  readonly isAt: (place: TutorialPlace) => boolean;
  /** Ce tuto peut-il commencer (ses endroits existent, son premier repère est à l'écran) ? */
  readonly canStart: (tutorial: Tutorial) => boolean;
  /** Rien d'autre ne demande l'attention (page de titre, résumé du retour, fiche ouverte). */
  readonly free: boolean;
}

/** Un pas : la session qui suit, les gestes à compter, et s'il faut garder la mémoire. */
export interface Move {
  readonly session: TutorialSession;
  readonly gestures: readonly Gesture[];
  readonly save: boolean;
}

const still = (session: TutorialSession): Move => ({ session, gestures: [], save: false });

export function openSession(memory: TutorialMemory, now: number): TutorialSession {
  return { memory, running: null, since: now, know: null };
}

function finish(session: TutorialSession, running: Running, now: number): Move {
  const ok: Gesture = `tutoOk${running.id}`;
  return {
    session: {
      memory: rememberTutorial(session.memory, running, "done"),
      running: null,
      since: now,
      know: { id: running.id, shownAt: now },
    },
    gestures: [ok, firstGestureGesture((running.firstAt ?? now) - running.startedAt)],
    save: !running.replay,
  };
}

/** À chaque changement de l'écran : finit le tuto en cours s'il est fait, ou en commence un. */
export function advance(session: TutorialSession, scene: Scene): Move {
  const running = session.running;
  if (running !== null) {
    return currentStep(running, scene.isAt) === null
      ? finish(session, running, scene.now)
      : still(session);
  }
  if (!scene.free || session.know !== null) return still(session);
  const next = nextTutorial({
    tier: scene.tier,
    memory: session.memory,
    since: session.since,
    now: scene.now,
    canStart: scene.canStart,
  });
  if (next === null) return still(session);
  const go: Gesture = `tutoGo${next.id}`;
  return {
    session: { ...session, running: startTutorial(next.id, scene.now) },
    gestures: [go],
    save: false,
  };
}

/** Le joueur a touché un repère. */
export function touch(session: TutorialSession, mark: TutorialMark, scene: Scene): Move {
  if (session.running === null) return still(session);
  const running = touchMark(session.running, mark, { isAt: scene.isAt, now: scene.now });
  if (running === session.running) return still(session);
  return advance({ ...session, running }, scene);
}

/** Le joueur a changé d'onglet ou de rubrique : c'est un geste, le premier s'il n'y en a pas eu. */
export function placeChanged(session: TutorialSession, now: number): TutorialSession {
  if (session.running === null || session.running.firstAt !== null) return session;
  return { ...session, running: notePlaceReached(session.running, now) };
}

/** « Passer » : le tuto s'arrête, il reste à faire dans le « ? ». */
export function skip(session: TutorialSession, scene: Scene): Move {
  const running = session.running;
  if (running === null) return still(session);
  const no: Gesture = `tutoNo${running.id}`;
  const index = currentStep(running, scene.isAt)?.index ?? 0;
  return {
    session: {
      memory: rememberTutorial(session.memory, running, "skipped"),
      running: null,
      since: scene.now,
      know: null,
    },
    gestures: [no, skipStepGesture(index)],
    save: !running.replay,
  };
}

/** « À savoir » se ferme : sur « Compris », ou au premier toucher ailleurs. */
export function closeKnow(session: TutorialSession, now: number): Move {
  if (session.know === null) return still(session);
  return {
    session: { ...session, know: null, since: now },
    gestures: [knowGesture(now - session.know.shownAt)],
    save: false,
  };
}

/** Le bandeau : le tuto, son chapitre, les gestes faits et à faire, les touchers d'un geste répété. */
export interface Band {
  readonly id: TutorialId;
  readonly chapter: number;
  readonly done: number;
  readonly total: number;
  /** Pour un geste répété : combien de fois, et combien sont faits. */
  readonly taps: { readonly done: number; readonly of: number } | null;
}

export function bandOf(
  session: TutorialSession,
  isAt: (place: TutorialPlace) => boolean,
): Band | null {
  const running = session.running;
  if (running === null) return null;
  const progress = stepProgress(running, isAt);
  const step = currentStep(running, isAt)?.step;
  const of = step !== undefined && "touch" in step ? (step.times ?? 1) : 1;
  return {
    id: running.id,
    chapter: tutorialChapter(tutorialOf(running.id)),
    done: progress.done,
    total: progress.total,
    taps: progress.taps === null ? null : { done: progress.taps, of },
  };
}

const ROMAN: readonly (readonly [number, string])[] = [
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];

/** Le numéro d'un chapitre, en chiffres romains : le palier plus un. */
export function chapterNumeral(chapter: number): string {
  let left = chapter + 1;
  let text = "";
  for (const [value, letters] of ROMAN) {
    while (left >= value) {
      text += letters;
      left -= value;
    }
  }
  return text;
}

/** La marge entre l'élément et l'anneau, et la taille de la flèche gravée. */
export const RING_PAD = 6;
const ARROW = { width: 64, height: 26, gap: 8 } as const;

/**
 * Où poser la flèche : à gauche de l'anneau, pointée vers lui ; à droite quand il n'y a pas la
 * place à gauche (une colonne d'onglets sur ordinateur) ; dessous, pointée vers le haut, quand il
 * n'y a la place d'aucun côté. Aucune pour un élément sur toute la largeur.
 */
export function arrowOf(
  box: {
    readonly top: number;
    readonly left: number;
    readonly width: number;
    readonly height: number;
    readonly wide: boolean;
  },
  room: number,
): { readonly left: number; readonly top: number; readonly turn: number } | null {
  if (box.wide) return null;
  const middle = box.top + box.height / 2 - ARROW.height / 2;
  const left = box.left - RING_PAD - ARROW.gap - ARROW.width;
  if (left >= 0) return { left, top: middle, turn: 0 };
  const right = box.left + box.width + RING_PAD + ARROW.gap;
  if (right + ARROW.width <= room) return { left: right, top: middle, turn: 180 };
  return {
    left: box.left + box.width / 2 - ARROW.width / 2,
    top: box.top + box.height + RING_PAD + ARROW.gap + ARROW.width / 2 - ARROW.height / 2,
    turn: -90,
  };
}
