import { rivalName } from "@o27/core";
import type { BattleSide, BattleTroop, PlayerState, Report } from "@o27/core";
import type { HeroId, TextKey, TroopId } from "@o27/data";
import { lostCells } from "./battleWords";
import { factIcons, line, overflowFact, percent, signed, sideShape, troopIcon } from "./facts";
import type { Fact, FactIcon } from "./facts";
import { heroName } from "./heroView";
import { lootFacts } from "./reportFacts";
import { nameOf } from "./reportText";
import type { BattleReport } from "./reportText";
import { fillText, formatCount, translate } from "./text";
import type { Lang } from "./text";

export type CampId = "attacker" | "defender";

export interface BattleNames {
  readonly attacker: string;
  readonly defender: string;
  readonly title: string;
}

export interface CampTroop {
  readonly troop: TroopId;
  readonly name: string;
  readonly count: string;
  readonly lost: string;
  readonly hasLost: boolean;
}

export interface CampHero {
  readonly hero: HeroId;
  readonly name: string;
  readonly level: number;
  readonly stars: number;
  readonly bonus: Fact;
}

export interface Camp {
  readonly id: CampId;
  readonly role: string;
  readonly mine: boolean;
  readonly name: string;
  readonly ally: boolean;
  readonly force: Fact;
  readonly hero: CampHero | null;
  readonly troops: readonly CampTroop[];
  readonly lost: Fact | null;
}

export interface Facing {
  readonly camps: readonly [Camp, Camp];
  readonly heroes: boolean;
}

export interface Spoils {
  readonly said: string | null;
  readonly facts: readonly Fact[];
}

const BEAST = "e:";

function nothing(report: Report): TextKey {
  if (report.kind === "defense" || report.kind === "leviathan") return "battle.spoils.untouched";
  if (report.won && report.who.startsWith(BEAST)) return "battle.spoils.chest";
  return report.lost > 0 ? "battle.spoils.full" : "battle.spoils.none";
}

export function battleSpoils(lang: Lang, report: Report): Spoils {
  const t = (key: TextKey): string => translate(lang, key);
  if (report.kind === "escort") {
    return {
      said: t(report.won ? "story.after.escortHeld" : "story.after.escortTaken"),
      facts: [],
    };
  }
  const loot = lootFacts(lang, report);
  const overflow = overflowFact(lang, report.lost);
  return {
    said: loot.length > 0 ? null : t(nothing(report)),
    facts: overflow === null ? loot : [...loot, overflow],
  };
}

export function ownLosses(lang: Lang, report: Report): Fact | null {
  if (report.kind !== "escort" && report.battle !== undefined) return null;
  return {
    label:
      report.troops > 0 ? lostCells(lang, report.troops) : translate(lang, "story.return.none"),
    parts: [{ icon: line("cell") }, { icon: line("fallen"), text: signed(lang, -report.troops) }],
  };
}

function byCount(troops: readonly BattleTroop[]): BattleTroop[] {
  return [...troops].sort((a, b) => b.count - a.count || b.each - a.each);
}

function heroOf(lang: Lang, id: CampId, side: BattleSide): CampHero | null {
  const hero = side.hero;
  if (hero === undefined) return null;
  const p = formatCount(hero.percent, lang);
  return {
    hero: hero.hero,
    name: heroName(lang, hero.hero),
    level: hero.level,
    stars: hero.stars,
    bonus: {
      label: fillText(translate(lang, `battle.hero.${id}`), { p }),
      parts: [
        {
          icon: line(id === "attacker" ? "attack" : "defense"),
          text: signed(lang, hero.percent, percent(lang, hero.percent)),
        },
      ],
    },
  };
}

function lostOf(lang: Lang, troops: readonly BattleTroop[]): Fact | null {
  if (troops.length === 0) return null;
  const lost = troops.reduce((sum, entry) => sum + entry.lost, 0);
  return {
    label: lost > 0 ? lostCells(lang, lost) : translate(lang, "story.return.none"),
    parts: [{ icon: line("fallen"), text: signed(lang, -lost) }],
  };
}

export function foeName(lang: Lang, state: PlayerState, report: Report): string {
  if (report.kind === "hunt") {
    return nameOf(lang, state, report) ?? translate(lang, "battle.camp.prey");
  }
  const name =
    report.kind === "leviathan" ? nameOf(lang, state, report) : rivalName(state, report.who);
  return name === null || name === "" ? translate(lang, "battle.camp.unknown") : name;
}

type Who = Pick<Camp, "name" | "mine" | "ally">;

function whoIs(
  lang: Lang,
  state: PlayerState,
  report: BattleReport,
  id: CampId,
  names: BattleNames | undefined,
): Who {
  if (names !== undefined) return { name: names[id], mine: false, ally: false };
  if (report.kind === "escort") {
    return id === "defender"
      ? { name: foeName(lang, state, report), mine: false, ally: true }
      : { name: translate(lang, "battle.camp.unknown"), mine: false, ally: false };
  }
  return id === report.battle.mine
    ? { name: translate(lang, "battle.camp.you"), mine: true, ally: false }
    : { name: foeName(lang, state, report), mine: false, ally: false };
}

export function battleFacing(
  lang: Lang,
  state: PlayerState,
  report: BattleReport,
  names?: BattleNames,
): Facing {
  const camp = (id: CampId): Camp => {
    const side = report.battle[id];
    const who = whoIs(lang, state, report, id, names);
    const role = translate(lang, id === "attacker" ? "battle.attack" : "battle.defense");
    const n = formatCount(side.total, lang);
    return {
      id,
      role,
      ...who,
      force: {
        label: fillText(translate(lang, "battle.side"), { what: role, name: who.name, n }),
        parts: [{ icon: line(id === "attacker" ? "attack" : "defense"), text: n }],
      },
      hero: heroOf(lang, id, side),
      troops: byCount(side.troops).map((entry) => ({
        troop: entry.troop,
        name: translate(lang, `troop.${entry.troop}.name`),
        count: formatCount(entry.count, lang),
        lost: signed(lang, -entry.lost),
        hasLost: entry.lost > 0,
      })),
      lost: lostOf(lang, side.troops),
    };
  };
  return { camps: [camp("attacker"), camp("defender")], heroes: report.kind !== "hunt" };
}

function campIcons(camp: Camp): (FactIcon | "level")[] {
  const icons: (FactIcon | "level")[] = factIcons([camp.force]);
  if (camp.mine) icons.unshift(line("cell"));
  if (camp.ally) icons.unshift(sideShape("ally"));
  if (camp.hero !== null) icons.push("level", line("star"), ...factIcons([camp.hero.bonus]));
  if (camp.troops.length > 0) icons.push(line("cells"), line("fallen"));
  return [...icons, ...camp.troops.map((entry) => troopIcon(entry.troop))];
}

export function facingIcons(facing: Facing): (FactIcon | "level")[] {
  return facing.camps.flatMap(campIcons);
}
