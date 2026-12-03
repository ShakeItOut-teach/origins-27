/**
 * Redemander le podium (R-139, tâche A5 ; spécification fin de saison, partie 4.3, points 8 et 9).
 * Tant qu'il se compte, l'écran le redemande toutes les `podiumPollSeconds`. Une panne se dit à
 * l'écran, et l'attente double après chaque échec, jusqu'à `podiumRetryMaxSeconds`. Chaque joueur
 * y ajoute son propre décalage, tiré de sa graine et non du hasard : à la fermeture, tous les
 * écrans basculent à la même seconde ; leurs demandes suivantes s'étalent.
 */
import { SEASON_CLOSING } from "@o27/data";
import type { TextKey } from "@o27/data";
import type { PodiumReply } from "./podium";
import { podiumPending } from "./season-close";

/** Ce que l'écran sait du podium : la dernière réponse lue, et si la dernière demande a échoué. */
export interface PodiumView {
  readonly reply: PodiumReply | null;
  readonly failed: boolean;
}

export const PODIUM_START: PodiumView = { reply: null, failed: false };

/** Le décalage propre au joueur, en secondes, de 0 à `podiumSpreadSeconds`. */
export function podiumOffsetSeconds(seed: number): number {
  const span = SEASON_CLOSING.podiumSpreadSeconds + 1;
  return ((Math.trunc(seed) % span) + span) % span;
}

/** L'attente avant la prochaine demande, en millisecondes, après `failures` échecs de suite. */
export function podiumWaitMs(failures: number, offsetSeconds: number): number {
  const { podiumPollSeconds, podiumRetryMaxSeconds } = SEASON_CLOSING;
  const seconds = Math.min(podiumRetryMaxSeconds, podiumPollSeconds * 2 ** Math.min(failures, 16));
  return (seconds + offsetSeconds) * 1000;
}

export interface PodiumPoll {
  /** Lit le podium ; `null` quand le serveur ne répond pas, refuse ou répond autre chose. */
  readonly load: () => Promise<PodiumReply | null>;
  readonly onView: (view: PodiumView) => void;
  readonly offsetSeconds: number;
  /** Lance `run` dans `ms` millisecondes ; rend de quoi l'annuler. */
  readonly later?: (run: () => void, ms: number) => () => void;
}

const afterDelay = (run: () => void, ms: number): (() => void) => {
  const timer = setTimeout(run, ms);
  return () => {
    clearTimeout(timer);
  };
};

/** Demande le podium tout de suite, puis tant qu'il se compte ou que la demande échoue. */
export function pollPodium({
  load,
  onView,
  offsetSeconds,
  later = afterDelay,
}: PodiumPoll): () => void {
  let alive = true;
  let failures = 0;
  let view = PODIUM_START;
  let cancel = (): void => undefined;
  const ask = (): void => {
    void load()
      .catch(() => null)
      .then((reply) => {
        if (!alive) return;
        failures = reply === null ? failures + 1 : 0;
        view = reply === null ? { ...view, failed: true } : { reply, failed: false };
        onView(view);
        if (reply === null || podiumPending(reply)) {
          cancel = later(ask, podiumWaitMs(failures, offsetSeconds));
        }
      });
  };
  ask();
  return () => {
    alive = false;
    cancel();
  };
}

/** Ce que dit l'écran à la place du podium ; `null` quand le podium est là. */
export function podiumNote(view: PodiumView, offline: boolean): TextKey | null {
  if (offline) return "closing.offline";
  if (view.reply !== null && view.reply.podium !== null) return null;
  if (view.failed) return "closing.failed";
  return view.reply === null ? "closing.loading" : "closing.counting";
}

/** Ce que dit l'écran à la place de la ligne du joueur ; `null` quand elle est là. */
export function mineNote(view: PodiumView, offline: boolean): TextKey | null {
  if (offline) return "closing.offline";
  const reply = view.reply;
  if (reply === null) return view.failed ? "closing.failed" : "closing.loading";
  if (reply.mine !== null) return null;
  // Le podium prêt, toutes les parties de la saison sont figées : celle-ci n'en était pas une.
  return reply.podium === null ? "closing.notFrozen" : "closing.noGame";
}
