/**
 * Ce que l'écran dit du tournoi des APEX (ADR 0111) : des choix d'affichage et des phrases, sans
 * règle de jeu (règle F-01). Les points, les rangs et les combats viennent du serveur, calculés
 * par le moteur ; ici, on les range et on les écrit. Chaque phrase est une clé de `data` à trous
 * (règle F-07) ; les nombres passent par `formatCount`, les rangs par `formatOrdinal`.
 */
import { HALL_OF_FAME_MEMBERS } from "@o27/core";
import type { FameApex, HallOfFameLine } from "@o27/core";
import type { TextKey } from "@o27/data";
import { fillText } from "./researchTree";
import { formatCount, formatOrdinal, translate } from "./text";
import type { Lang } from "./text";
import type { MeetingRow, StandingRow, TournamentReply } from "./tournament";

type Counted = Extract<TournamentReply, { readonly kind: "counted" }>;

/** Au plus autant de lignes montrées d'abord, dans le classement comme dans les rencontres. */
export const FIRST_ROWS = 10;

/** Un nombre et son mot, au singulier ou au pluriel selon la langue (G-35 : jamais « (s) »). */
function counted(lang: Lang, n: number, one: TextKey, other: TextKey): string {
  const rule = new Intl.PluralRules(lang === "fr" ? "fr-FR" : "en-GB");
  return fillText(translate(lang, rule.select(n) === "one" ? one : other), {
    n: formatCount(n, lang),
  });
}

export function pointsText(lang: Lang, n: number): string {
  return counted(lang, n, "tournament.points.one", "tournament.points.other");
}

export function wonText(lang: Lang, n: number): string {
  return counted(lang, n, "tournament.won.one", "tournament.won.other");
}

/** Un APEX en une ligne : sa lignée et ses points. */
export function apexLine(lang: Lang, apex: Pick<FameApex, "lineage" | "points">): string {
  return fillText(translate(lang, "tournament.apexLine"), {
    lineage: translate(lang, `lineage.${apex.lineage}.name`),
    points: pointsText(lang, apex.points),
  });
}

/** La ligne du joueur : sa place sur le nombre d'APEX, ses points, ses rencontres gagnées. */
export function mineLine(lang: Lang, me: StandingRow, total: number): string {
  return fillText(translate(lang, "tournament.mineLine"), {
    place: formatOrdinal(me.rank, lang),
    total: formatCount(total, lang),
    points: pointsText(lang, me.points),
    won: wonText(lang, me.won),
  });
}

const asFame = (row: StandingRow): FameApex => ({
  name: row.name,
  lineage: row.lineage,
  banner: row.banner,
  points: row.points,
  won: row.won,
  rank: row.rank,
});

/**
 * Le Hall of Fame du monde, tel qu'il est gardé (ADR 0111, 25A) : l'alliance première, ses APEX
 * humains les mieux classés, et le meilleur APEX humain. Le même dessin qu'à la Gazette.
 */
export function worldFame(reply: Counted): Omit<HallOfFameLine, "seasonStart"> {
  const humans = reply.standings.filter((row) => row.human);
  const first = reply.banners[0];
  const champion = humans[0];
  return {
    world: reply.world,
    winner:
      first === undefined
        ? null
        : {
            banner: first.banner,
            points: first.points,
            apexes: first.apexes,
            members: humans
              .filter((row) => row.banner === first.banner)
              .slice(0, HALL_OF_FAME_MEMBERS)
              .map(asFame),
          },
    champion: champion === undefined ? null : asFame(champion),
  };
}

/** Les premiers du classement, et le joueur s'il est plus loin : il se retrouve toujours. */
export function firstStandings(
  standings: readonly StandingRow[],
  me: StandingRow | null,
): readonly StandingRow[] {
  const first = standings.slice(0, FIRST_ROWS);
  const mine = me === null ? undefined : standings.find((row) => row.slot === me.slot);
  return mine === undefined || first.includes(mine) ? first : [...first, mine];
}

/** Une rencontre prête à montrer : l'adversaire, l'issue, et à qui va le troisième point. */
export interface MeetingLine {
  readonly meeting: MeetingRow;
  /** L'adversaire, `null` s'il manque au classement (ligne abîmée). */
  readonly foe: StandingRow | null;
  readonly won: boolean;
  /** Le troisième point est au joueur : ses points moins ses combats gagnés. */
  readonly thirdMine: boolean;
  /** Ce qui reste des cellules filles est égal des deux côtés. */
  readonly tie: boolean;
}

/** Les rencontres du joueur, de l'adversaire le mieux classé au dernier. */
export function meetingLines(reply: Counted): readonly MeetingLine[] {
  const bySlot = new Map(reply.standings.map((row) => [row.slot, row]));
  return reply.meetings
    .map((meeting) => {
      const [mine, theirs] = meeting.points;
      const combatsWon = meeting.combats.filter((combat) => combat.won).length;
      return {
        meeting,
        foe: bySlot.get(meeting.opponent) ?? null,
        won: mine > theirs,
        thirdMine: mine - combatsWon === 1,
        tie: meeting.left[0] === meeting.left[1],
      };
    })
    .sort(
      (one, other) =>
        (one.foe?.rank ?? Number.MAX_SAFE_INTEGER) - (other.foe?.rank ?? Number.MAX_SAFE_INTEGER),
    );
}

/** Le nom de l'adversaire ; une lignée sans nom quand il manque au classement. */
export function foeName(lang: Lang, line: MeetingLine): string {
  return line.foe?.name ?? translate(lang, "tournament.unknownFoe");
}

/** L'issue d'une rencontre : « Gagnée 2–1 », « Perdue 0–3 ». */
export function meetingResult(lang: Lang, line: MeetingLine): string {
  const [mine, theirs] = line.meeting.points;
  return fillText(translate(lang, line.won ? "tournament.meetingWon" : "tournament.meetingLost"), {
    mine,
    theirs,
  });
}

/** À qui va un point : « 1 point pour vous », ou pour l'adversaire nommé. */
export function pointFor(lang: Lang, mine: boolean, name: string): string {
  return mine
    ? translate(lang, "tournament.pointYou")
    : fillText(translate(lang, "tournament.pointThem"), { name });
}

/** Le jour où commence une saison du Hall of Fame, écrit à la façon de la langue. */
export function seasonDate(lang: Lang, seasonStart: number): string {
  return new Date(seasonStart).toLocaleDateString(lang === "fr" ? "fr-FR" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Sous le nom d'un APEX : sa lignée, puis son alliance, « Sans alliance » ou « Organisme de l'océan ». */
export function standingCaption(lang: Lang, row: StandingRow): string {
  const t = (key: TextKey): string => translate(lang, key);
  let who = t("tournament.ocean");
  if (row.human)
    who = row.banner === null ? t("tournament.unaligned") : t(`banner.${row.banner}.name`);
  return fillText(t("tournament.caption"), { lineage: t(`lineage.${row.lineage}.name`), who });
}
