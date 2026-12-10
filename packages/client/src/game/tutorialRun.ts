/**
 * Un tuto qui se déroule (ADR 0068) : lequel commence, quand il finit, ce qu'on retient et
 * les gestes à compter (règle C-17). Des fonctions pures : l'écran les branche
 * (`useTutorial.ts`) sans rien décider lui-même.
 */
import {
  currentStep,
  ringTarget,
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
import { roman } from "./roman";
import { canTeach } from "./tutorialMarks";
import type { TabsContext } from "./tabs";
import type { Running, TutorialMemory } from "./tutorial";
import type { GameEvent } from "@o27/core";
import type { Gesture, Tutorial, TutorialId, TutorialMark, TutorialPlace } from "@o27/data";

/** Où en sont les tutos sur cet appareil. */
export interface TutorialSession {
  readonly memory: TutorialMemory;
  readonly running: Running | null;
  /** La fin du dernier tuto, ou l'ouverture du jeu : le suivant attend un peu après. */
  readonly since: number;
  /** « À savoir » montré, depuis quand, et s'il vient d'un tuto rejoué (alors non compté). */
  readonly know: {
    readonly id: TutorialId;
    readonly shownAt: number;
    readonly replay?: boolean;
  } | null;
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

/**
 * Un tuto fini. Rejoué, il n'est compté que par `tutoReplay`, au départ : ni fini, ni temps,
 * pour que les mesures des premières fois restent propres.
 */
function finish(session: TutorialSession, running: Running, now: number): Move {
  const ok: Gesture = `tutoOk${running.id}`;
  return {
    session: {
      memory: rememberTutorial(session.memory, running, "done"),
      running: null,
      since: now,
      know: running.replay
        ? { id: running.id, shownAt: now, replay: true }
        : { id: running.id, shownAt: now },
    },
    gestures: running.replay
      ? []
      : [ok, firstGestureGesture((running.firstAt ?? now) - running.startedAt)],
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

/**
 * Ce que le jeu fait suffit à certains tutos, où que le joueur l'ait fait. « Ouvrir un coffre » :
 * un coffre de quête, un coffre gardé (défi, ligue…) ou le cadeau d'alliance, pas seulement le
 * bouton de la page des quêtes (demande du propriétaire du 10/12/2026). Un coffre ouvert tout
 * seul, parce que trop attendaient, n'est pas un geste du joueur : il ne compte pas.
 */
const DONE_BY: Partial<Readonly<Record<TutorialId, (event: GameEvent) => boolean>>> = {
  Chest: (event) =>
    event.type === "chestOpened" ||
    event.type === "allianceGift" ||
    (event.type === "rewardOpened" && !event.auto),
};

/** Le jeu vient de produire ces événements : le tuto en cours est fini s'ils en sont le but. */
export function happened(
  session: TutorialSession,
  events: readonly GameEvent[],
  now: number,
): Move {
  const running = session.running;
  if (running === null) return still(session);
  const goal = DONE_BY[running.id];
  return goal !== undefined && events.some(goal) ? finish(session, running, now) : still(session);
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
    gestures: running.replay ? [] : [no, skipStepGesture(index)],
    save: !running.replay,
  };
}

/** « À savoir » se ferme : sur « Compris », ou au premier toucher ailleurs. */
export function closeKnow(session: TutorialSession, now: number): Move {
  if (session.know === null) return still(session);
  return {
    session: { ...session, know: null, since: now },
    gestures: session.know.replay === true ? [] : [knowGesture(now - session.know.shownAt)],
    save: false,
  };
}

/**
 * « Commencer » ou « Rejouer » depuis le « ? » : le tuto choisi commence tout de suite, à la place
 * de celui en cours. Un tuto déjà fait se rejoue sans rien changer à ce que l’appareil retient.
 */
export function startFromHelp(session: TutorialSession, id: TutorialId, now: number): Move {
  const replay = session.memory.done.has(id);
  const gesture: Gesture = replay ? "tutoReplay" : `tutoGo${id}`;
  return {
    session: { ...session, running: startTutorial(id, now, replay), know: null, since: now },
    gestures: [gesture],
    save: false,
  };
}

/** Les gestes comptés quand le « ? » s’ouvre : ouvert, et ouvert pendant un tuto. */
export function helpGestures(session: TutorialSession): Gesture[] {
  return session.running === null ? ["helpOpen"] : ["helpOpen", "helpInTuto"];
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

/** Le numéro d'un chapitre, en chiffres romains : le palier plus un. */
export function chapterNumeral(chapter: number): string {
  return roman(chapter + 1);
}

/** Les signes du bandeau : un par geste, plein s'il est fait ; et le geste en cours, pour la lecture à voix haute. */
export function bandMarks(
  band: Band,
  signs: { readonly done: string; readonly left: string },
): { readonly marks: string; readonly step: number } {
  const left = Math.max(0, band.total - band.done);
  return {
    marks: signs.done.repeat(band.done) + signs.left.repeat(left),
    step: Math.min(band.done + 1, band.total),
  };
}

/** La marge entre l'élément et l'anneau, et la taille de la flèche gravée. */
export const RING_PAD = 6;
export const ARROW = { width: 64, height: 26, gap: 8 } as const;

/**
 * Où poser la flèche : à gauche de l'anneau, pointée vers lui ; à droite quand il n'y a pas la
 * place à gauche (une colonne d'onglets sur ordinateur) ; dessous, pointée vers le haut, quand il
 * n'y a la place d'aucun côté. Aucune pour un élément sur toute la largeur, ni pour un onglet
 * d'une rangée : posée à côté, elle barrerait les onglets voisins ; posée dessus ou dessous, la
 * barre voisine. L'anneau suffit à le montrer.
 */
export function arrowOf(
  box: {
    readonly top: number;
    readonly left: number;
    readonly width: number;
    readonly height: number;
    readonly wide: boolean;
    readonly row?: boolean;
  },
  room: number,
): { readonly left: number; readonly top: number; readonly turn: number } | null {
  if (box.wide || box.row === true) return null;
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

/** L'écran est-il libre pour qu'un tuto commence ? Une fiche ouverte (un voile) le fait attendre, sauf le choix d'une mutation. */
export function screenFree(look: {
  readonly free: boolean;
  readonly choosing: boolean;
  readonly veilOpen: boolean;
}): boolean {
  return look.free && (look.choosing || !look.veilOpen);
}

/**
 * Ce tuto peut-il commencer ? Ses endroits existent ; pendant un choix, seul un tuto qui commence
 * par un toucher commence ; et ce premier toucher (ou le chemin qui y mène) est à l'écran.
 */
export function startable(
  tutorial: Tutorial,
  look: {
    readonly tabs: TabsContext;
    readonly choosing: boolean;
    readonly shown: (mark: TutorialMark) => boolean;
  },
): boolean {
  const first = tutorial.steps[0];
  if (first === undefined || !canTeach(tutorial.steps, look.tabs)) return false;
  if ("at" in first) return !look.choosing;
  return ringTarget(first, look.shown) !== null;
}

/** L'anneau : la place de l'élément visé, s'il est sur une planche noire, et la largeur de l'écran. */
export interface Ring {
  readonly top: number;
  readonly left: number;
  readonly width: number;
  readonly height: number;
  /** Un élément sur plus de la moitié de l'écran n'a pas besoin de flèche. */
  readonly wide: boolean;
  /** L'élément est un onglet d'une rangée posée à l'horizontale (la barre du bas, les rubriques). */
  readonly row: boolean;
  readonly plate: boolean;
  readonly room: number;
}

/**
 * L'anneau autour d'un élément lu à l'écran. Aucun quand une fiche ouverte le cache : l'anneau
 * ne se dessine jamais par-dessus une fenêtre, autour de ce qu'elle recouvre.
 */
export function ringFrom(seen: {
  readonly box: {
    readonly top: number;
    readonly left: number;
    readonly width: number;
    readonly height: number;
  };
  readonly room: number;
  readonly row: boolean;
  readonly plate: boolean;
  readonly hidden: boolean;
}): Ring | null {
  if (seen.hidden) return null;
  return {
    top: Math.round(seen.box.top),
    left: Math.round(seen.box.left),
    width: Math.round(seen.box.width),
    height: Math.round(seen.box.height),
    wide: seen.box.width > seen.room * 0.6,
    row: seen.row,
    plate: seen.plate,
    room: seen.room,
  };
}

/**
 * L'élément est-il un onglet d'une rangée posée à l'horizontale ? Oui si sa liste d'onglets est
 * plus large que haute (la barre du bas, les rubriques) ; non pour la colonne d'onglets de
 * l'ordinateur, ni pour un élément hors d'une liste.
 */
export function isRow(
  list: { readonly width: number; readonly height: number } | undefined,
): boolean {
  return list !== undefined && list.width > list.height;
}

export const sameRing = (a: Ring | null, b: Ring | null): boolean =>
  a === b ||
  (a !== null &&
    b !== null &&
    a.top === b.top &&
    a.left === b.left &&
    a.width === b.width &&
    a.height === b.height &&
    a.wide === b.wide &&
    a.row === b.row &&
    a.plate === b.plate &&
    a.room === b.room);

/**
 * Un toucher n'importe où : hors de « À savoir », il le ferme ; sur le repère attendu, le tuto
 * avance. `hits` dit si le toucher est tombé sur un repère.
 */
export function tapped(
  session: TutorialSession,
  tap: { readonly inKnow: boolean; readonly hits: (mark: TutorialMark) => boolean },
  scene: Scene,
): Move {
  const closed = tap.inKnow ? still(session) : closeKnow(session, scene.now);
  const running = closed.session.running;
  const step = running === null ? null : currentStep(running, scene.isAt);
  if (step === null || !("touch" in step.step) || !tap.hits(step.step.touch)) return closed;
  const moved = touch(closed.session, step.step.touch, scene);
  return {
    session: moved.session,
    gestures: [...closed.gestures, ...moved.gestures],
    save: closed.save || moved.save,
  };
}
