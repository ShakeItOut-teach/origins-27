/**
 * « J'ai déjà joué » (QV-19, comme The Ants) : à une saison nouvelle, les tutos reviennent, mais
 * un joueur qui les a finis une saison d'avant peut les passer d'un coup. Leurs récompenses sont
 * gardées (ADR 0070) : quand le moteur accepte de donner l'une d'elles (il refuse celle d'un
 * chapitre pas encore ouvert), son « À savoir » s'ouvre et le hook la demande, puis la montre.
 * Rien ne touche à l’écran : `useTutorial.ts` les branche.
 */
import { applyOrder } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { TutorialId } from "@o27/data";
import type { TutorialMemory } from "./tutorial";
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

/**
 * Les récompenses gardées, telles que le moteur les jugerait maintenant (essai à blanc, rien
 * n'est envoyé) : `ready`, il les donnerait ; `gone`, il les refuse pour toujours (déjà reçues).
 * Celles qu'il refuse parce que leur chapitre n'est pas ouvert (`locked`) restent dues.
 */
export function owedNow(
  memory: TutorialMemory,
  state: PlayerState,
): { readonly ready: TutorialId[]; readonly gone: TutorialId[] } {
  const ready: TutorialId[] = [];
  const gone: TutorialId[] = [];
  for (const id of [...(memory.owed ?? none)].sort()) {
    const tried = applyOrder(state, { type: "claimTutorial", tutorial: id }, state.now);
    if (tried.ok) ready.push(id);
    else if (tried.error !== "locked") gone.push(id);
  }
  return { ready, gone };
}

/** La mémoire sans ces récompenses : montrées (le hook les demande) ou refusées pour toujours. */
export function paid(memory: TutorialMemory, ids: readonly TutorialId[]): TutorialMemory {
  if (ids.length === 0) return memory;
  return { ...memory, owed: new Set([...(memory.owed ?? none)].filter((id) => !ids.includes(id))) };
}

/**
 * À chaque rendu : la saison qui se joue, puis une récompense gardée que le moteur donnerait
 * maintenant. Son « À savoir » s'ouvre (ADR 0070, point 5) ; le hook la demande alors comme celle
 * d'un tuto qui vient de finir, et la montre. Une à la fois, quand aucun tuto ne tourne et
 * qu'aucun « À savoir » n'est ouvert. Seulement sur un écran libre : le jeu est prêt, la partie
 * affichée est bien celle du joueur (avant la réponse du serveur, la saison n'est pas la sienne).
 */
export function seasonMove(
  session: TutorialSession,
  look: { readonly free: boolean; readonly state: PlayerState },
): Move {
  const still: Move = { session, gestures: [], save: false };
  if (!look.free) return still;
  const turned = turnSeason(session.memory, look.state.seasonStart);
  const { ready, gone } = owedNow(turned, look.state);
  const idle = session.running === null && session.know === null;
  const next = idle ? ready[0] : undefined;
  const memory = paid(turned, next === undefined ? gone : [...gone, next]);
  if (memory === session.memory) return still;
  const know = next === undefined ? session.know : { id: next, shownAt: look.state.now };
  return { session: { ...session, memory, know }, gestures: [], save: true };
}
