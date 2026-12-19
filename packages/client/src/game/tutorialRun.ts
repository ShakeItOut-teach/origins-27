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
  rewindLastTouch,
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
  /**
   * Le but de ce tuto est-il atteint dans la partie (`tutorialGoals.ts`) ? `null` : son but ne se
   * lit pas dans la partie, il est fait quand ses gestes le sont.
   */
  readonly achieved?: (id: TutorialId) => boolean | null;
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
function finish(session: TutorialSession, running: Running, now: number, timed = true): Move {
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
      : timed
        ? [ok, firstGestureGesture((running.firstAt ?? now) - running.startedAt)]
        : [ok],
    save: !running.replay,
  };
}

/** Le but du tuto, lu dans la partie ; jamais pour un tuto rejoué, qui se refait geste par geste. */
function goalOf(running: Running, scene: Scene): boolean | null {
  return running.replay ? null : (scene.achieved?.(running.id) ?? null);
}

/**
 * Le tuto en cours : fini dès que la partie montre son but atteint, où que le joueur l'ait fait ;
 * sinon quand ses gestes sont faits. Des gestes faits sans que le but le soit (le bouton d'une
 * autre fiche, un ordre refusé) ne le finissent pas : il revient au dernier geste.
 */
function carryOn(session: TutorialSession, running: Running, scene: Scene): Move {
  const goal = goalOf(running, scene);
  if (goal === true) return finish(session, running, scene.now);
  if (currentStep(running, scene.isAt) !== null) return still(session);
  const back = goal === false ? rewindLastTouch(running) : null;
  if (back === null) return finish(session, running, scene.now);
  return { session: { ...session, running: back }, gestures: [], save: false };
}

/**
 * À chaque changement de l'écran : finit le tuto en cours s'il est fait, ou en commence un. Un
 * tuto dont la partie montre déjà le but atteint est fait dès qu'il commence : il ne demande
 * jamais de bâtir ce qui est déjà bâti.
 */
export function advance(session: TutorialSession, scene: Scene): Move {
  const running = session.running;
  if (running !== null) return carryOn(session, running, scene);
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
  const started = startTutorial(next.id, scene.now);
  if (goalOf(started, scene) === true) {
    // Déjà fait : compté fini, sans temps jusqu'au premier geste (il n'y en a pas eu).
    const done = finish(session, started, scene.now, false);
    return { ...done, gestures: [go, ...done.gestures] };
  }
  return { session: { ...session, running: started }, gestures: [go], save: false };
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
 * « Espionner » finit à l'envoi d'une sonde, même perdue ; « Attaquer » au départ d'un pillage
 * (observations de jeu du 19/12/2026, `tutorialGoals.ts`).
 */
const DONE_BY: Partial<Readonly<Record<TutorialId, (event: GameEvent) => boolean>>> = {
  Chest: (event) =>
    event.type === "chestOpened" ||
    event.type === "allianceGift" ||
    (event.type === "rewardOpened" && !event.auto),
  // Une sonde envoyée, qu'elle revienne avec un rapport ou qu'elle soit perdue.
  Spy: (event) => event.type === "rivalSpied" || event.type === "rivalSpyFailed",
  // Un pillage parti, d'où qu'on l'ait lancé ; jamais une attaque subie.
  Attack: (event) => event.type === "raidSent",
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

/** « Passer » : le tuto s'arrête, il reste à faire dans l'aide. */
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
 * « Commencer » ou « Rejouer » depuis l'aide : le tuto choisi commence tout de suite, à la place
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

/** Les gestes comptés quand l’aide s’ouvre : ouvert, et ouvert pendant un tuto. */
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

/**
 * La place de l'élément que montre le tuto, lue à l'écran. Elle ne sert plus à dessiner : le
 * cadre est posé sur l'élément lui-même (ADR 0092, `tutorialFrame.ts`). Elle sert seulement à
 * refermer un repère de gauche ouvert de lui-même qui le cacherait (`infoRail.ts`).
 */
export interface Ring {
  readonly top: number;
  readonly left: number;
  readonly width: number;
  readonly height: number;
  /** L'élément est rangé dans les repères eux-mêmes (le bouton de la crise). */
  readonly inRail: boolean;
}

/**
 * La place d'un élément lu à l'écran. Aucune quand une fiche ouverte le cache : le cadre ne se
 * montre jamais sous une fenêtre, autour de ce qu'elle recouvre.
 */
export function ringFrom(seen: {
  readonly box: {
    readonly top: number;
    readonly left: number;
    readonly width: number;
    readonly height: number;
  };
  readonly hidden: boolean;
  readonly inRail: boolean;
}): Ring | null {
  if (seen.hidden) return null;
  return {
    top: Math.round(seen.box.top),
    left: Math.round(seen.box.left),
    width: Math.round(seen.box.width),
    height: Math.round(seen.box.height),
    inRail: seen.inRail,
  };
}

export const sameRing = (a: Ring | null, b: Ring | null): boolean =>
  a === b ||
  (a !== null &&
    b !== null &&
    a.top === b.top &&
    a.left === b.left &&
    a.width === b.width &&
    a.height === b.height &&
    a.inRail === b.inRail);

/**
 * « À savoir » attend, caché, sous une fenêtre ouverte (charte, G-18 ; ADR 0101) : un toucher
 * dans la fenêtre ne le ferme pas, et son temps de lecture repart de ce toucher.
 */
function holdKnow(session: TutorialSession, now: number): Move {
  const know = session.know;
  if (know === null || know.shownAt === now) return still(session);
  return { session: { ...session, know: { ...know, shownAt: now } }, gestures: [], save: false };
}

/**
 * Un toucher n'importe où : hors de « À savoir », il le ferme, sauf sous une fenêtre ouverte
 * (`veilOpen`), où il attend ; sur le repère attendu, le tuto avance. `hits` dit si le toucher
 * est tombé sur un repère.
 */
export function tapped(
  session: TutorialSession,
  tap: {
    readonly inKnow: boolean;
    readonly veilOpen?: boolean;
    readonly hits: (mark: TutorialMark) => boolean;
  },
  scene: Scene,
): Move {
  const closed = tap.inKnow
    ? still(session)
    : tap.veilOpen === true
      ? holdKnow(session, scene.now)
      : closeKnow(session, scene.now);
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
