import { battleAdvice, losesWithout, onLand, plannedLosses } from "@o27/core";
import type { Battle, BattleAdvice, BattleLine, BattleSide, PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { TextKey } from "@o27/data";
import type { Camp, CampId } from "./battleReport";
import { battleRuleNumbers } from "./battleRules";
import { landWordKey } from "./eventNames";
import { WALL, factIcons, line, percent, signed, troopIcon } from "./facts";
import type { Fact, FactIcon, FactPart } from "./facts";
import { humanNote } from "./heroTimes";
import { preyTarget } from "./partyMemory";
import type { BattleReport } from "./reportText";
import { fillText, formatCount, localeOf, pluralForm, translate } from "./text";
import type { Lang } from "./text";

export interface WhyCamp {
  readonly id: CampId;
  readonly role: string;
  readonly title: Fact;
  readonly facts: readonly Fact[];
}

export interface Why {
  readonly gap: Fact;
  readonly tips: readonly Fact[];
  readonly camps: readonly WhyCamp[];
}

interface Ctx {
  readonly lang: Lang;
  readonly battle: Battle;
  readonly own: boolean;
  readonly hunt: boolean;
  readonly advice: BattleAdvice;
  readonly t: (key: TextKey) => string;
  readonly n: (value: number) => string;
}

const LINE_ICON: Readonly<Record<BattleLine["key"], FactIcon>> = {
  guard: line("defense"),
  weakened: line("weakened"),
  attackBonus: line("attack"),
  strike: line("strike"),
  rivalAttack: line("attack"),
  wall: WALL,
  defenseBonus: line("defense"),
  reinforcements: line("ally"),
};

function gapFact(ctx: Ctx): Fact {
  const { lang, battle, advice, t, n } = ctx;
  if (!ctx.own) {
    const m = n(advice.margin);
    return {
      label: fillText(t("battle.gap"), { m }),
      parts: [{ icon: line("gap"), text: m }],
    };
  }
  const raid = battle.mine === "attacker";
  const value = !advice.won && raid ? advice.missing : advice.margin;
  const outcome = advice.won ? "Won" : "Lost";
  return {
    label: fillText(t(`battle.key.${raid ? "raid" : "defense"}${outcome}`), {
      a: n(battle.attacker.total),
      d: n(battle.defender.total),
      m: n(value),
      p: advice.marginPercent,
    }),
    parts: [
      { icon: line("gap"), text: signed(lang, advice.won ? value : -value) },
      ...(advice.won && raid ? [{ text: percent(lang, advice.marginPercent) }] : []),
    ],
  };
}

function tipFacts(ctx: Ctx): Fact[] {
  const { lang, battle, advice, t, n } = ctx;
  if (advice.won || !ctx.own) return [];
  const raid = battle.mine === "attacker";
  const facts: Fact[] = [];
  if (advice.troop !== null) {
    const form = pluralForm(advice.troopCount, lang);
    facts.push({
      label: fillText(t(`battle.advice.${raid ? "troops" : "home"}.${form}`), {
        n: n(advice.troopCount),
        troop: t(`troop.${advice.troop}.name`),
      }),
      parts: [
        { icon: line("gap") },
        { icon: troopIcon(advice.troop), text: signed(lang, advice.troopCount) },
      ],
    });
  } else if (!raid) {
    facts.push({
      label: t("battle.advice.none"),
      parts: [{ icon: line("gap") }, { icon: line("cells") }, { icon: WALL }],
    });
  }
  if (advice.strikeWouldWin) {
    const p = advice.strikePercent;
    facts.push({
      label: fillText(t("battle.advice.strike"), { p }),
      parts: [
        { icon: line("gap") },
        { icon: line("strike"), text: signed(lang, p, percent(lang, p)) },
      ],
    });
  }
  return facts;
}

function wallLabel(ctx: Ctx, level: number): string {
  if (level === 0) return ctx.t("battle.membrane");
  return fillText(ctx.t("battle.wallLevel"), {
    wall: ctx.t("organelle.wall.name"),
    level: ctx.n(level),
  });
}

function lineKey(ctx: Ctx, entry: BattleLine, id: CampId): TextKey {
  if (entry.key === "guard" && ctx.hunt) return "battle.line.prey";
  if (entry.key !== "attackBonus") return `battle.line.${entry.key}`;
  if (id === "attacker") return "battle.line.attackBonusOwn";
  return entry.percent < 0 ? "battle.line.attackMalus" : "battle.line.attackBonus";
}

function lineLabel(ctx: Ctx, entry: BattleLine, id: CampId): string {
  if (entry.name !== undefined) return fillText(ctx.t("battle.line.ally"), { name: entry.name });
  if (entry.key === "wall" && entry.level !== undefined) return wallLabel(ctx, entry.level);
  const bonus = entry.key === "attackBonus" || entry.key === "defenseBonus";
  return fillText(ctx.t(lineKey(ctx, entry, id)), {
    p: bonus ? signed(ctx.lang, entry.percent) : Math.abs(entry.percent),
  });
}

function lineFact(ctx: Ctx, side: BattleSide, id: CampId, entry: BattleLine): Fact {
  const start = entry === side.lines[0] && side.troops.length === 0;
  const value = start ? ctx.n(Math.abs(entry.value)) : signed(ctx.lang, entry.value);
  const p = entry.percent;
  const parts: FactPart[] = [
    {
      icon: entry.name === undefined ? LINE_ICON[entry.key] : line("ally"),
      ...(entry.name === undefined ? {} : { name: entry.name }),
      ...(entry.level === undefined ? {} : { level: entry.level }),
    },
    ...(p === 0 ? [] : [{ text: signed(ctx.lang, p, percent(ctx.lang, Math.abs(p))) }]),
    { text: value },
  ];
  return {
    label: fillText(ctx.t("battle.lineValue"), { line: lineLabel(ctx, entry, id), n: value }),
    parts,
  };
}

function troopFacts(ctx: Ctx, side: BattleSide): Fact[] {
  return side.troops.map((entry) => {
    const each = fillText(ctx.t("battle.each"), { n: ctx.n(entry.count), each: ctx.n(entry.each) });
    const total = ctx.n(entry.count * entry.each);
    const sum = fillText(ctx.t("battle.sum"), { each, n: total });
    const times = fillText(ctx.t("story.times"), {
      n: BALANCE.hunt.strongMultiplier.toLocaleString(localeOf(ctx.lang)),
    });
    const said = fillText(ctx.t("battle.troopForce"), {
      troop: ctx.t(`troop.${entry.troop}.name`),
      each,
      n: total,
    });
    return {
      label: entry.strong
        ? fillText(ctx.t("story.then"), { a: said, b: ctx.t("battle.strong") })
        : said,
      parts: entry.strong
        ? [{ icon: troopIcon(entry.troop) }, { icon: line("strong"), text: times }, { text: sum }]
        : [{ icon: troopIcon(entry.troop), text: sum }],
    };
  });
}

function lossFacts(ctx: Ctx, side: BattleSide, camp: Camp): Fact[] {
  if (side.lossPercent === null || side.troops.length === 0) return [];
  const size = side.troops.reduce((sum, entry) => sum + entry.count, 0);
  const lost = side.troops.reduce((sum, entry) => sum + entry.lost, 0);
  const spared = plannedLosses(size, side.lossPercent, camp.id === "attacker") - lost;
  return [
    {
      label: fillText(ctx.t("battle.losses"), { p: side.lossPercent, n: ctx.n(lost) }),
      parts: [{ icon: line("fallen"), text: percent(ctx.lang, side.lossPercent) }],
    },
    ...(camp.mine && spared > 0
      ? [
          {
            label: fillText(ctx.t("battle.spared"), { k: ctx.n(spared) }),
            parts: [{ icon: line("spared"), text: ctx.n(spared) }],
          },
        ]
      : []),
  ];
}

function decisive(ctx: Ctx, side: BattleSide, forces: readonly Fact[]): Fact[] {
  const values = [
    ...side.troops.map((entry) => entry.count * entry.each),
    ...side.lines.map((entry) => entry.value),
  ];
  const top = values.indexOf(Math.max(...values));
  const alone =
    values.filter((value) => value !== 0).length < 2 ||
    top === -1 ||
    !losesWithout(ctx.battle, values[top] ?? 0);
  if (alone || !ctx.advice.won) return [...forces];
  return forces.map((fact, index) =>
    index === top
      ? {
          label: fillText(ctx.t("story.then"), { a: fact.label, b: ctx.t("battle.decisive") }),
          parts: [...fact.parts, { icon: line("key") }],
        }
      : fact,
  );
}

function campWhy(ctx: Ctx, camp: Camp): WhyCamp {
  const side = ctx.battle[camp.id];
  const forces = [
    ...troopFacts(ctx, side),
    ...side.lines.map((entry) => lineFact(ctx, side, camp.id, entry)),
  ];
  return {
    id: camp.id,
    role: camp.role,
    title: camp.force,
    facts: [...(camp.mine ? decisive(ctx, side, forces) : forces), ...lossFacts(ctx, side, camp)],
  };
}

export function battleWhy(
  lang: Lang,
  state: PlayerState,
  report: BattleReport,
  camps: readonly Camp[],
): Why {
  const land = onLand(state);
  const ctx: Ctx = {
    lang,
    battle: report.battle,
    own: camps.some((camp) => camp.mine),
    hunt: report.kind === "hunt",
    advice: battleAdvice(report.battle, report.kind),
    t: (key) => translate(lang, landWordKey(land, key)),
    n: (value) => formatCount(value, lang),
  };
  return {
    gap: gapFact(ctx),
    tips: tipFacts(ctx),
    camps: camps.map((camp) => campWhy(ctx, camp)),
  };
}

export function whyIcons(why: Why): (FactIcon | "level")[] {
  const facts = [why.gap, ...why.tips, ...why.camps.flatMap((camp) => [camp.title, ...camp.facts])];
  return [line("key"), ...factIcons(facts)];
}

export function battleRules(lang: Lang, report: BattleReport): string[] {
  const t = (key: TextKey): string => translate(lang, key);
  if (report.kind === "hunt") {
    const giant = preyTarget(report.who) === "leviathan";
    return [t("battle.rules.hunt"), ...(giant ? [t("battle.rules.giant")] : [])];
  }
  if (report.kind === "leviathan") {
    return [
      fillText(t("battle.rules.leviathan"), { p: BALANCE.events.leviathan.lossPercent }),
      t("battle.rules.giant"),
      t("battle.simulated"),
    ];
  }
  const { battle } = report;
  const rules = fillText(
    t(battle.mine === "attacker" ? "battle.rules.raid" : "battle.rules.defense"),
    battleRuleNumbers(),
  );
  const foe = battle.mine === "attacker" ? battle.defender : battle.attacker;
  if (foe.lossPercent === null) return [rules, t("battle.simulated")];
  const taught = report.kind === "defense" && report.trained !== undefined;
  return taught ? [rules, humanNote(lang)] : [rules];
}
