/**
 * Redemander le podium (R-139, tâche A5 ; spécification fin de saison, partie 4.3, points 8 et 9).
 * Tant qu'il se compte, l'écran le redemande (`serverPoll.ts` : le pas, l'attente qui double après
 * une panne, le décalage propre à chaque joueur, le retour du réseau).
 */
import type { TextKey } from "@o27/data";
import type { PodiumReply } from "./podium";
import { podiumPending } from "./season-close";
import { pollOffsetSeconds, pollServer, pollWaitMs } from "./serverPoll";
import type { ServerPoll, ServerView } from "./serverPoll";

/** Ce que l'écran sait du podium : la dernière réponse lue, et si la dernière demande a échoué. */
export type PodiumView = ServerView<PodiumReply>;

export const PODIUM_START: PodiumView = { reply: null, failed: false };

/** Le décalage propre au joueur, en secondes, de 0 à `podiumSpreadSeconds`. */
export const podiumOffsetSeconds = pollOffsetSeconds;

/** L'attente avant la prochaine demande, en millisecondes, après `failures` échecs de suite. */
export const podiumWaitMs = pollWaitMs;

export type PodiumPoll = Omit<ServerPoll<PodiumReply>, "pending">;

/** Demande le podium tout de suite, puis tant qu'il se compte ou que la demande échoue. */
export function pollPodium(poll: PodiumPoll): () => void {
  return pollServer({ ...poll, pending: podiumPending });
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
