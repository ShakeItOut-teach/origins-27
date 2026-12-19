/**
 * Les prochains instants où prévenir le joueur sur son téléphone (QV-20, ADR 0083) : la fin du
 * chantier en cours, une heure avant la fin du bouclier, l'instant où l'attaque d'un rival
 * simulé devient visible (le même avertissement qu'à l'écran), et le début de la crise de saison
 * (RD-02). Le serveur les écrit en base après chaque visite et chaque ordre ; une sorte que le
 * palier n'a pas ouverte n'est jamais prévue. Seuls les instants à venir comptent : le joueur
 * qui est là voit déjà le reste.
 *
 * Les attaques ne s'arrêtent pas à la prochaine : le moteur fait avancer la partie sans le
 * joueur, attaque après attaque, et annonce aussi celles qui suivront s'il ne revient pas
 * (au plus `NOTIFY.attacksAhead`). Chaque avance a un coût borné (règle B-22).
 */
import { NOTIFY, NOTIFY_KINDS, NOTIFY_UNLOCK, UNLOCKS } from "@o27/data";
import type { NotifyKind } from "@o27/data";
import { advance } from "./advance";
import { crisisStartsAt } from "./crisis";
import { warningMinutes } from "./paths";
import { incomingRaid } from "./incoming-raid";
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

/**
 * Les instants où les prochaines attaques s'affichent si le joueur ne revient pas : la partie
 * avance jusqu'à l'heure où chaque attaque prévue s'annoncerait, puis jusqu'à son arrivée, et
 * la suivante est lue. Un instant n'est retenu que si, à cette heure-là, l'écran montre vraiment
 * cette attaque : une attaque remise (nuit, bouclier, personne autour pour attaquer) n'est pas
 * annoncée. Le tour compte quand même : la boucle a son plafond. Après la saison, plus rien.
 */
function attackMoments(state: PlayerState): number[] {
  const end = seasonEndsAt(state);
  const seen: number[] = [];
  let current = state;
  for (let turn = 0; turn < 2 * NOTIFY.attacksAhead && seen.length < NOTIFY.attacksAhead; turn++) {
    const raid = current.nextRaidAt;
    if (raid === null || raid > end || raid < current.now) break;
    const at = Math.max(current.now, raid - warningMinutes(current) * MINUTE_MS);
    // Avancer en deux fois donne le même résultat qu'en une (`advance`).
    const announced = advance(current, at).state;
    if (at > state.now && incomingRaid(announced)?.arrivesAt === raid) seen.push(at);
    const next = advance(announced, raid).state;
    if (next.nextRaidAt === raid) break;
    current = next;
  }
  return seen;
}

function momentOf(state: PlayerState, kind: Exclude<NotifyKind, "attack">): number | null {
  if (kind === "build") return state.construction?.endsAt ?? null;
  if (kind === "crisis") return crisisStartsAt(state.seasonStart);
  return state.shieldUntil - NOTIFY.shieldLeadMinutes * MINUTE_MS;
}

/**
 * Les instants à venir, dans l'ordre des sortes : les attaques (de la plus proche à la plus
 * lointaine), puis le bouclier, le chantier et la crise, une fois chacun.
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
