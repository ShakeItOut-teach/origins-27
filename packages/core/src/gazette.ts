/**
 * La Gazette de l'océan : le résumé du jour. Rien n'est stocké, sauf le bilan des combats du
 * joueur : tout le reste se lit dans les classements, les bannières et les événements.
 */
import { BALANCE, FOSSIL_IDS, SEASON_DAYS } from "@o27/data";
import type { ApexLineage, BannerId, FossilId, GeneFamily, ZoneEventKind } from "@o27/data";
import { bannerList } from "./alliance";
import { humansBySlot } from "./crowd";
import type { BannerRow } from "./alliance";
import { oceanEvents } from "./events";
import { leagueOf, ranking } from "./power";
import type { RankRow } from "./power";
import { createRng } from "./rng";
import { speciesOf } from "./species";
import { DAY_MS } from "./types";
import type { HumanApex, PlayerState } from "./types";
import { seasonDay } from "./unlock";
import { apexShown, humanFamilies } from "./vitrine";

export type GazetteNews =
  | { readonly kind: "zoneOpens"; readonly zone: number }
  | { readonly kind: "event"; readonly event: ZoneEventKind; readonly zone: number }
  | { readonly kind: "lastDays"; readonly days: number }
  | { readonly kind: "leader"; readonly name: string; readonly me: boolean }
  | { readonly kind: "allianceLeads"; readonly banner: BannerId }
  /** Une espèce humaine a pris pied sur la terre ferme aujourd'hui (BP-04). */
  | {
      readonly kind: "apexLanded";
      readonly name: string;
      readonly lineage: ApexLineage;
      readonly me: boolean;
    };

/** Un APEX inscrit au journal du serveur : qui, quelle lignée, quel jour, à quelle place. */
export interface ApexEntry {
  readonly name: string;
  readonly lineage: ApexLineage;
  readonly day: number;
  readonly place: number;
  readonly me: boolean;
}

export interface Gazette {
  readonly day: number;
  /** Jours qu'il reste avant la fin de la saison ; 0 quand elle est finie. */
  readonly daysLeft: number;
  /** La nouvelle du jour ; `null` par calme plat. */
  readonly headline: GazetteNews | null;
  readonly briefs: readonly GazetteNews[];
  readonly top: readonly RankRow[];
  readonly leading: BannerRow | null;
  /** Le premier du classement du butin. */
  readonly raider: RankRow | null;
  readonly rank: number;
  readonly league: number;
  readonly wins: number;
  readonly losses: number;
  readonly fossil: FossilId;
  /** La part de chaque famille de gènes chez les espèces humaines ; `null` s'il y en a trop peu. */
  readonly families: Readonly<Record<GeneFamily, number>> | null;
  /** Les APEX humains de la saison, le premier arrivé d'abord (BP-04). */
  readonly apexes: readonly ApexEntry[];
}

/**
 * Le journal des APEX : le joueur et les humains de son monde qui ont pris pied sur la terre
 * ferme, tels que leurs vitrines le disent, le premier arrivé d'abord ; à égalité, la place
 * puis le nom départagent.
 */
function apexJournal(state: PlayerState): ApexEntry[] {
  const entry = (name: string, apex: HumanApex, me: boolean): ApexEntry => ({
    name,
    lineage: apex.lineage,
    day: seasonDay(state, apex.at),
    place: apex.place,
    me,
  });
  const mine = apexShown(state).apex;
  const entries =
    mine === undefined ? [] : [{ at: mine.at, entry: entry(speciesOf(state).name, mine, true) }];
  for (const card of humansBySlot(state).values()) {
    if (card.apex !== undefined)
      entries.push({ at: card.apex.at, entry: entry(card.name, card.apex, false) });
  }
  return entries
    .sort(
      (one, other) =>
        one.at - other.at ||
        one.entry.place - other.entry.place ||
        (one.entry.name < other.entry.name ? -1 : 1),
    )
    .map(({ entry: line }) => line);
}

let fossilSeed = -1;
let fossilOrder: readonly FossilId[] = [];

/** Le fossile d'un jour de saison : chaque saison les montre dans un ordre différent. */
export function fossilOfDay(worldSeed: number, day: number): FossilId {
  if (fossilSeed !== worldSeed) {
    const rng = createRng((worldSeed ^ 0x68e31da4) >>> 0);
    rng.next();
    rng.next();
    const order: FossilId[] = [...FOSSIL_IDS];
    for (let index = order.length - 1; index > 0; index--) {
      const other = rng.int(index + 1);
      const moved = order[index];
      const swapped = order[other];
      if (moved === undefined || swapped === undefined) continue;
      order[index] = swapped;
      order[other] = moved;
    }
    fossilOrder = order;
    fossilSeed = worldSeed;
  }
  const count = fossilOrder.length;
  return fossilOrder[(((day - 1) % count) + count) % count] ?? "trilobite";
}

/** La Gazette du jour, telle que ce joueur la lit. */
export function gazette(state: PlayerState): Gazette {
  const day = seasonDay(state, state.now);
  const daysLeft = Math.max(0, SEASON_DAYS + 1 - day);
  const dayStart = state.seasonStart + (day - 1) * DAY_MS;
  const power = ranking(state, "power");
  const loot = ranking(state, "loot");
  const banners = bannerList(state);

  const apexes = apexJournal(state);
  // Les APEX du jour font la une : c'est l'inscription au journal du serveur (BP-04).
  const news: GazetteNews[] = apexes
    .filter((entry) => entry.day === day)
    .map(({ name, lineage, me }) => ({ kind: "apexLanded", name, lineage, me }));
  BALANCE.ocean.zones.forEach((zone, index) => {
    if (zone.openDay === day && index > 0) news.push({ kind: "zoneOpens", zone: index });
  });
  // Les événements nés aujourd'hui, le Léviathan d'abord : c'est lui qui fait peur.
  const born = oceanEvents(state.worldSeed, state.now)
    .filter((event) => event.startsAt >= dayStart)
    .sort(
      (one, other) =>
        Number(other.kind === "leviathan") - Number(one.kind === "leviathan") ||
        (one.id < other.id ? -1 : 1),
    );
  for (const event of born.slice(0, 4)) {
    news.push({ kind: "event", event: event.kind, zone: event.zone });
  }
  if (daysLeft > 0 && daysLeft <= 3) news.push({ kind: "lastDays", days: daysLeft });

  const headline = news[0] ?? null;
  const briefs: GazetteNews[] = news.slice(1);
  const first = power.rows[0];
  if (first !== undefined) briefs.push({ kind: "leader", name: first.name, me: first.me });
  const leading = banners[0] ?? null;
  if (leading !== null) briefs.push({ kind: "allianceLeads", banner: leading.banner });

  const mine = state.daily.day === day ? state.daily : { wins: 0, losses: 0 };
  return {
    day,
    daysLeft,
    headline,
    briefs,
    top: power.rows.slice(0, 3),
    leading,
    raider: loot.rows[0] ?? null,
    rank: power.mine.rank,
    league: leagueOf(power.mine.rank, power.rows.length),
    wins: mine.wins,
    losses: mine.losses,
    fossil: fossilOfDay(state.worldSeed, day),
    families: humanFamilies(state),
    apexes,
  };
}
