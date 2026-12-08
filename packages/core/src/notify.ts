/**
 * Les prochains instants où prévenir le joueur sur son téléphone (QV-20, ADR 0083) : la fin du
 * chantier en cours, une heure avant la fin du bouclier, et l'instant où l'attaque d'un rival
 * simulé devient visible (le même avertissement qu'à l'écran). Le serveur les écrit en base
 * après chaque visite et chaque ordre ; une sorte que le palier n'a pas ouverte n'est jamais
 * prévue. Seuls les instants à venir comptent : le joueur qui est là voit déjà le reste.
 */
import { NOTIFY, NOTIFY_KINDS, NOTIFY_UNLOCK, UNLOCKS } from "@o27/data";
import type { NotifyKind } from "@o27/data";
import { warningMinutes } from "./paths";
import { nightEnd } from "./protection";
import type { PlayerState } from "./types";

const MINUTE_MS = 60_000;

export interface NotifyMoment {
  readonly kind: NotifyKind;
  readonly at: number;
}

/** Vrai si la table de déblocage a ouvert la sorte à ce palier. */
export function notifyKindOpen(kind: NotifyKind, tier: number): boolean {
  const element = NOTIFY_UNLOCK[kind];
  return UNLOCKS.some((unlock) => unlock.tier <= tier && unlock.ui.includes(element));
}

/** L'instant où l'attaque prévue s'affiche à l'écran ; rien si elle tombe pendant la nuit. */
function attackSeenAt(state: PlayerState): number | null {
  const raid = state.nextRaidAt;
  if (raid === null || nightEnd(state, raid) > raid) return null;
  return raid - warningMinutes(state) * MINUTE_MS;
}

function momentOf(state: PlayerState, kind: NotifyKind): number | null {
  if (kind === "build") return state.construction?.endsAt ?? null;
  if (kind === "shield") return state.shieldUntil - NOTIFY.shieldLeadMinutes * MINUTE_MS;
  return attackSeenAt(state);
}

/** Les instants à venir, une sorte au plus une fois, dans l'ordre des sortes. */
export function notifyMoments(state: PlayerState): NotifyMoment[] {
  const moments: NotifyMoment[] = [];
  for (const kind of NOTIFY_KINDS) {
    if (!notifyKindOpen(kind, state.tier)) continue;
    const at = momentOf(state, kind);
    if (at !== null && at > state.now) moments.push({ kind, at });
  }
  return moments;
}
