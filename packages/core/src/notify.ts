/**
 * Les prochains instants où prévenir le joueur sur son téléphone (QV-20, ADR 0083) : la fin du
 * chantier en cours, une heure avant la fin du bouclier, et l'instant où l'attaque d'un rival
 * simulé devient visible (le même avertissement qu'à l'écran). Le serveur les écrit en base
 * après chaque visite et chaque ordre ; une sorte que le palier n'a pas ouverte n'est jamais
 * prévue. Seuls les instants à venir comptent : le joueur qui est là voit déjà le reste.
 *
 * Les attaques ne s'arrêtent pas à la prochaine : le moteur fait avancer la partie sans le
 * joueur, attaque après attaque, et annonce aussi celles qui suivront s'il ne revient pas
 * (au plus `NOTIFY.attacksAhead`). Chaque avance a un coût borné (règle B-22).
 */
import { NOTIFY, NOTIFY_KINDS, NOTIFY_UNLOCK, UNLOCKS } from "@o27/data";
import type { NotifyKind } from "@o27/data";
import { advance } from "./advance";
import { warningMinutes } from "./paths";
import { nightEnd } from "./protection";
import type { PlayerState } from "./types";
import { seasonEndsAt } from "./unlock";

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

/**
 * Les instants où les prochaines attaques s'affichent si le joueur ne revient pas : la partie
 * avance jusqu'à chaque attaque prévue, qui se joue, puis la suivante est lue. Une attaque
 * remise (nuit, personne autour) ne compte pas, mais le tour non plus : la boucle a son plafond.
 * Après la saison, plus aucune attaque.
 */
function attackMoments(state: PlayerState): number[] {
  const end = seasonEndsAt(state);
  const seen: number[] = [];
  let current = state;
  for (let turn = 0; turn < 2 * NOTIFY.attacksAhead && seen.length < NOTIFY.attacksAhead; turn++) {
    const raid = current.nextRaidAt;
    if (raid === null || raid > end || raid < current.now) break;
    const at = attackSeenAt(current);
    if (at !== null && at > state.now) seen.push(at);
    const next = advance(current, raid).state;
    if (next.nextRaidAt === raid) break;
    current = next;
  }
  return seen;
}

function momentOf(state: PlayerState, kind: "shield" | "build"): number | null {
  if (kind === "build") return state.construction?.endsAt ?? null;
  return state.shieldUntil - NOTIFY.shieldLeadMinutes * MINUTE_MS;
}

/**
 * Les instants à venir, dans l'ordre des sortes : les attaques (de la plus proche à la plus
 * lointaine), puis le bouclier et le chantier, une fois chacun.
 */
export function notifyMoments(state: PlayerState): NotifyMoment[] {
  const moments: NotifyMoment[] = [];
  for (const kind of NOTIFY_KINDS) {
    if (!notifyKindOpen(kind, state.tier)) continue;
    if (kind === "attack") {
      for (const at of attackMoments(state)) moments.push({ kind, at });
      continue;
    }
    const at = momentOf(state, kind);
    if (at !== null && at > state.now) moments.push({ kind, at });
  }
  return moments;
}
