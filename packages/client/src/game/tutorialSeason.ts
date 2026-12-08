/**
 * « J'ai déjà joué » (QV-19, comme The Ants) : à une saison nouvelle, les tutos reviennent, mais
 * un joueur qui les a finis une saison d'avant peut les passer d'un coup. Leurs récompenses sont
 * gardées (ADR 0070) : chacune est demandée quand son chapitre s'ouvre, puisque le moteur refuse
 * celle d'un chapitre pas encore atteint. Rien ne touche à l’écran : `useTutorial.ts` les branche.
 */
import { tutorialChapter } from "@o27/data";
import type { OrderResult } from "@o27/core";
import type { Gesture, Order, TutorialId } from "@o27/data";
import { tutorialOf } from "./tutorial";
import type { TutorialMemory } from "./tutorial";
import { claimReward } from "./tutorialReward";
import type { Move, TutorialSession } from "./tutorialRun";

const none: ReadonlySet<TutorialId> = new Set();

/**
 * La mémoire à la saison qui se joue. La première fois, elle l'adopte sans rien changer. À une
 * saison plus récente, les tutos finis deviennent « déjà vus » et reviennent ; ceux qu'on avait
 * passés restent passés (le joueur les a refusés). Une saison plus ancienne (une partie d'essai
 * sur le même appareil) ne change rien.
 */
export function turnSeason(memory: TutorialMemory, season: number): TutorialMemory {
  if (memory.season === undefined) return { ...memory, season };
  if (season <= memory.season) return memory;
  return {
    done: new Set(),
    skipped: memory.skipped,
    season,
    known: new Set([...(memory.known ?? none), ...memory.done]),
    owed: new Set(),
  };
}

/** Le bouton « J'ai déjà joué » : pendant un tuto fini une saison d'avant, joué pour la première fois. */
export function canSkipAll(session: TutorialSession): boolean {
  const running = session.running;
  return running !== null && !running.replay && (session.memory.known ?? none).has(running.id);
}

/**
 * « J'ai déjà joué » : le tuto en cours s'arrête, et tous ceux finis une saison d'avant comptent
 * comme faits cette saison. Ceux déjà faits ou passés cette saison ne changent pas.
 */
export function skipAll(session: TutorialSession, now: number): Move {
  const memory = session.memory;
  const take = [...(memory.known ?? none)].filter(
    (id) => !memory.done.has(id) && !memory.skipped.has(id),
  );
  if (take.length === 0) return { session, gestures: [], save: false };
  return {
    session: {
      ...session,
      memory: {
        ...memory,
        done: new Set([...memory.done, ...take]),
        known: new Set(),
        owed: new Set([...(memory.owed ?? none), ...take]),
      },
      running: null,
      since: now,
      know: null,
    },
    gestures: ["tutoSkipAll"],
    save: true,
  };
}

/** Les récompenses gardées dont le chapitre est ouvert : à demander maintenant. */
export function owedNow(memory: TutorialMemory, tier: number): TutorialId[] {
  return [...(memory.owed ?? none)].filter((id) => tutorialChapter(tutorialOf(id)) <= tier).sort();
}

/** La mémoire une fois ces récompenses demandées : reçues ou refusées, elles ne sont plus dues. */
export function paid(memory: TutorialMemory, ids: readonly TutorialId[]): TutorialMemory {
  if (ids.length === 0) return memory;
  return { ...memory, owed: new Set([...(memory.owed ?? none)].filter((id) => !ids.includes(id))) };
}

/**
 * À chaque rendu : la saison qui se joue, puis les récompenses gardées dont le chapitre s'ouvre.
 * Seulement sur un écran libre : le jeu est prêt, la partie affichée est bien celle du joueur
 * (avant la réponse du serveur, la saison affichée n'est pas la sienne).
 */
export function seasonMove(
  session: TutorialSession,
  look: {
    readonly free: boolean;
    readonly season: number;
    readonly tier: number;
    readonly send: (order: Order) => OrderResult;
  },
): Move {
  if (!look.free) return { session, gestures: [], save: false };
  const turned = turnSeason(session.memory, look.season);
  const due = owedNow(turned, look.tier);
  const gestures: Gesture[] = [];
  for (const id of due) if (claimReward(id, look.send) !== null) gestures.push("tutoReward");
  const memory = paid(turned, due);
  if (memory === session.memory) return { session, gestures, save: false };
  return { session: { ...session, memory }, gestures, save: true };
}
