import { rivalName } from "@o27/core";
import type { BattleSide, BattleTroop, PlayerState, Report } from "@o27/core";
import type { HeroId, TextKey, TroopId } from "@o27/data";
import { lostFact } from "./battleWords";
import { factIcons, line, overflowFact, percent, signed, sideShape, troopIcon } from "./facts";
import type { Fact, FactIcon } from "./facts";
import { heroName, rarityName, rarityOf } from "./heroView";
import { preyTarget } from "./partyMemory";
import { lootFacts } from "./reportFacts";
import { nameOf } from "./reportText";
import type { BattleReport } from "./reportText";
import { changeFact } from "./statFacts";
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
  readonly rarity: string;
  readonly level: number;
  readonly stars: number;
  readonly bonus: Fact | null;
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
  readonly hasLost: boolean;
}

export interface Facing {
  readonly camps: readonly [Camp, Camp];
  readonly heroes: boolean;
}

export interface Spoils {
  readonly said: string | null;
  readonly facts: readonly Fact[];
}

function nothing(report: Report): TextKey {
  if (report.kind === "defense" || report.kind === "leviathan") return "battle.spoils.untouched";
  if (report.won && preyTarget(report.who) === "leviathan") return "battle.spoils.chest";
  return report.lost > 0 ? "battle.spoils.full" : "battle.spoils.none";
}

export function battleSpoils(lang: Lang, report: Report): Spoils {
  const t = (key: TextKey): string => translate(lang, key);
  if (report.kind === "escort") {
    const label = t(report.won ? "story.after.escortHeld" : "story.after.escortTaken");
    const parts = [{ icon: line("ally") }, { icon: line(report.won ? "won" : "beaten") }];
    return { said: null, facts: [{ label, parts }] };
  }
  const loot = lootFacts(lang, report);
  const overflow = overflowFact(lang, report.lost);
  return {
    said: loot.length > 0 ? null : t(nothing(report)),
    facts: overflow === null ? loot : [...loot, overflow],
  };
}

export function trainedFact(lang: Lang, report: Report): Fact | null {
  const { trained, battle } = report;
  if (trained === undefined) return null;
  const name = heroName(lang, trained.hero);
  const before = battle?.[battle.mine].hero?.level ?? trained.level;
  const n = signed(lang, trained.experience);
  const rose = before < trained.level;
  const [from, to] = [before, trained.level].map((level) => formatCount(level, lang));
  const level = changeFact(lang, from ?? "", to ?? "", { name: translate(lang, "label.level") });
  const gained = fillText(translate(lang, "battle.trained"), { name, n });
  return {
    label: `${gained}. ${level.label}`,
    parts: [
      { name },
      { icon: line("levelUp"), text: n },
      ...(rose ? [{ level: before }, { icon: line("then"), level: trained.level }] : []),
      ...(rose ? [] : [{ level: trained.level }]),
    ],
  };
}

export function ownLosses(lang: Lang, report: Report): Fact | null {
  if (report.kind !== "escort" && report.battle !== undefined) return null;
  const lost = lostFact(lang, report.troops);
  return { ...lost, parts: [{ icon: line("cell") }, ...lost.parts] };
}

function byCount(troops: readonly BattleTroop[]): BattleTroop[] {
  return [...troops].sort((a, b) => b.count - a.count || b.each - a.each);
}

function bonusOf(lang: Lang, id: CampId, value: number): Fact | null {
  if (value === 0) return null;
  return {
    label: fillText(translate(lang, `battle.hero.${id}`), { p: formatCount(value, lang) }),
    parts: [
      {
        icon: line(id === "attacker" ? "attack" : "defense"),
        text: signed(lang, value, percent(lang, value)),
      },
    ],
  };
}

function heroOf(lang: Lang, id: CampId, side: BattleSide): CampHero | null {
  const hero = side.hero;
  if (hero === undefined) return null;
  return {
    hero: hero.hero,
    name: heroName(lang, hero.hero),
    rarity: rarityName(lang, rarityOf(hero.hero)),
    level: hero.level,
    stars: hero.stars,
    bonus: bonusOf(lang, id, hero.percent),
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
    const lost = side.troops.reduce((sum, entry) => sum + entry.lost, 0);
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
      lost: side.troops.length === 0 ? null : lostFact(lang, lost),
      hasLost: lost > 0,
    };
  };
  return { camps: [camp("attacker"), camp("defender")], heroes: report.kind !== "hunt" };
}

function campIcons(camp: Camp): (FactIcon | "level")[] {
  const icons: (FactIcon | "level")[] = factIcons([camp.force]);
  if (camp.mine) icons.unshift(line("cell"));
  if (camp.ally) icons.unshift(sideShape("ally"));
  if (camp.hero !== null) {
    const { bonus } = camp.hero;
    icons.push("level", line("star"), ...(bonus === null ? [] : factIcons([bonus])));
  }
  if (camp.troops.length > 0) icons.push(line("cells"), line("fallen"));
  return [...icons, ...camp.troops.map((entry) => troopIcon(entry.troop))];
}

export function facingIcons(facing: Facing): (FactIcon | "level")[] {
  return facing.camps.flatMap(campIcons);
}
