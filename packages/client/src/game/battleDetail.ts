/**
 * Le détail chiffré d'un combat, en icônes et en chiffres (ADR 0144, ADR 0146, G-60) : la part
 * de chaque camp, ses cellules filles, ce qui s'ajoute à sa force, ses pertes, le butin. Chaque
 * chiffre de la fiche d'avant y reste ; chaque phrase devient le nom dit à voix haute.
 */
import { onLand, rivalName } from "@o27/core";
import type { Battle, BattleLine, BattleSide, PlayerState, Report } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { TextKey, TroopId } from "@o27/data";
import { battleRuleNumbers } from "./battleRules";
import { landWordKey } from "./eventNames";
import { WALL, factIcons, line, percent, signed, troopIcon } from "./facts";
import type { Fact, FactIcon, FactLine, FactPart } from "./facts";
import { fillText } from "./researchTree";
import { formatAmount, formatCount, formatSigned, translate } from "./text";
import type { Lang } from "./text";

const RESOURCES = ["sugar", "bricks", "proteins"] as const;

/** Une sorte de cellule fille d'un camp, sur une ligne du tableau. */
export interface DetailTroop {
  readonly troop: TroopId;
  readonly name: string;
  readonly count: string;
  readonly force: string;
  /** « 6 × 9 » : le nombre et la force de chacune. */
  readonly each: string;
  readonly share: string;
  readonly lost: string;
  readonly hasLost: boolean;
  /** « ×1,5 » quand elle est du bon type contre ce tempérament. */
  readonly strong: string | null;
}

export interface DetailSide {
  readonly id: "attacker" | "defender";
  readonly mine: boolean;
  readonly head: Fact;
  readonly troops: readonly DetailTroop[];
  readonly lines: readonly Fact[];
  /** Aucune cellule fille à la maison : seules la membrane et la Paroi défendaient. */
  readonly empty: Fact | null;
  readonly losses: readonly Fact[];
}

export interface Detail {
  readonly share: readonly Fact[];
  readonly attackShare: number;
  readonly sides: readonly DetailSide[];
  readonly loot: Fact | null;
  readonly overflow: Fact | null;
  /** Un camp simulé, sans cellules : la légende dit d'où vient sa force. */
  readonly simulated: boolean;
}

/** Les noms des colonnes du tableau, dits à voix haute ; leurs icônes à l'écran. */
export const COLUMNS = (side: "attacker" | "defender"): readonly [TextKey, FactLine | null][] => [
  ["battle.col.troop", null],
  ["battle.col.count", "cells"],
  [
    side === "attacker" ? "battle.col.attack" : "battle.col.defense",
    side === "attacker" ? "attack" : "defense",
  ],
  ["battle.col.share", "share"],
  ["battle.col.lost", "fallen"],
];

/** L'icône de chaque ligne de force ; le signe de son pour cent quand elle en a un. */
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

interface Ctx {
  readonly lang: Lang;
  readonly land: boolean;
  readonly t: (key: TextKey) => string;
  readonly n: (value: number) => string;
}

function lineLabel(ctx: Ctx, entry: BattleLine, side: "attacker" | "defender"): string {
  const { t } = ctx;
  const p = String(Math.abs(entry.percent));
  // Les renforts d'un allié humain, à son nom.
  if (entry.name !== undefined) return t("battle.line.ally").replace("{name}", entry.name);
  // Entre humains, les bonus d'attaque s'ajoutent à l'attaque au lieu d'affaiblir une garde.
  if (entry.key === "attackBonus" && side === "attacker") {
    return t("battle.line.attackBonusOwn").replace("{p}", p);
  }
  // Sur la terre ferme, la garde affaiblie l'est par les cendres (ADR 0115).
  return t(landWordKey(ctx.land, `battle.line.${entry.key}`)).replace("{p}", p);
}

/** Une ligne de force : son icône, son pour cent, ce qu'elle ajoute ; son nom à voix haute. */
function lineFact(ctx: Ctx, side: BattleSide, id: "attacker" | "defender", index: number): Fact {
  const entry = side.lines[index];
  if (entry === undefined) return { label: "", parts: [] };
  // La première ligne d'un camp sans cellules est son point de départ : sans signe.
  const start = index === 0 && side.troops.length === 0;
  const value = start ? ctx.n(Math.abs(entry.value)) : signed(ctx.lang, entry.value);
  const label = lineLabel(ctx, entry, id);
  const head: FactPart = {
    icon: entry.name === undefined ? LINE_ICON[entry.key] : line("ally"),
    ...(entry.name === undefined ? {} : { name: entry.name }),
    ...(entry.key === "wall" && entry.level !== undefined ? { level: entry.level } : {}),
  };
  const p = Math.abs(entry.percent);
  const parts: FactPart[] = [head];
  if (p > 0) {
    const sign = entry.key === "weakened" ? -p : p;
    parts.push({ text: signed(ctx.lang, sign, percent(ctx.lang, p)) });
  }
  parts.push({ text: value });
  return { label: fillText(ctx.t("battle.lineValue"), { line: label, n: value }), parts };
}

/**
 * Les pertes : la part que le combat prend, puis ce qu'il en reste une fois comptés les
 * pouvoirs qui épargnent des cellules (recherche militaire).
 */
function lossFacts(ctx: Ctx, side: BattleSide, attacker: boolean): Fact[] {
  if (side.lossPercent === null) return [];
  const { t, n } = ctx;
  const size = side.troops.reduce((sum, entry) => sum + entry.count, 0);
  const lost = side.troops.reduce((sum, entry) => sum + entry.lost, 0);
  // L'attaque garde toujours une survivante pour rentrer.
  const most = attacker ? Math.max(0, size - 1) : size;
  const planned = Math.min(most, Math.floor((size * side.lossPercent) / 100));
  const facts: Fact[] = [
    {
      label: fillText(t("battle.losses"), { p: String(side.lossPercent), n: n(lost) }),
      parts: [
        { icon: line("fallen"), text: percent(ctx.lang, side.lossPercent) },
        { text: signed(ctx.lang, -lost) },
      ],
    },
  ];
  if (planned > lost) {
    facts.push({
      label: fillText(t("battle.spared"), { k: n(planned - lost) }),
      parts: [{ icon: line("spared"), text: n(planned - lost) }],
    });
  }
  return facts;
}

function troopRows(ctx: Ctx, side: BattleSide): DetailTroop[] {
  const { t, n } = ctx;
  return side.troops.map((entry) => {
    const total = entry.count * entry.each;
    return {
      troop: entry.troop,
      name: t(`troop.${entry.troop}.name`),
      count: n(entry.count),
      force: n(total),
      each: fillText(t("battle.each"), { n: n(entry.count), each: n(entry.each) }),
      share: percent(ctx.lang, Math.round((100 * total) / Math.max(1, side.total))),
      lost: signed(ctx.lang, -entry.lost),
      hasLost: entry.lost > 0,
      strong: entry.strong
        ? fillText(t("story.times"), {
            n: BALANCE.hunt.strongMultiplier.toLocaleString(ctx.lang === "fr" ? "fr-FR" : "en-GB"),
          })
        : null,
    };
  });
}

/** `named` : un combat entre deux autres joueurs, lu dans le fil ; aucun camp n'est « vous ». */
function sideOf(
  ctx: Ctx,
  battle: Battle,
  id: "attacker" | "defender",
  name: string,
  named: boolean,
): DetailSide {
  const { t, n } = ctx;
  const side = battle[id];
  const mine = !named && id === battle.mine;
  const what = t(id === "attacker" ? "battle.attack" : "battle.defense");
  const head: Fact = {
    label: fillText(t("battle.side"), { what, name, n: n(side.total) }),
    parts: [
      { icon: line(id === "attacker" ? "attack" : "defense") },
      mine ? { icon: line("cell") } : { name },
      { text: n(side.total) },
    ],
  };
  return {
    id,
    mine,
    head,
    troops: troopRows(ctx, side),
    lines: side.lines.map((_, index) => lineFact(ctx, side, id, index)),
    empty:
      side.troops.length === 0 && mine
        ? { label: t("battle.noTroops"), parts: [{ icon: line("cells"), text: n(0) }] }
        : null,
    losses: lossFacts(ctx, side, id === "attacker"),
  };
}

function lootFacts(ctx: Ctx, report: Report, taken: boolean): Pick<Detail, "loot" | "overflow"> {
  const { t } = ctx;
  const found = RESOURCES.filter((id) => report[id] > 0);
  const loot: Fact | null =
    found.length === 0
      ? null
      : {
          label: t(taken ? "battle.loot.taken" : "battle.loot.gained"),
          parts: [
            { icon: line("loot") },
            ...found.map((id) => ({
              icon: line(id),
              text: formatSigned(taken ? -report[id] : report[id], ctx.lang),
            })),
          ],
        };
  const amount = formatAmount(report.lost, ctx.lang);
  const overflow: Fact | null =
    found.length > 0 && report.lost > 0
      ? {
          label: fillText(t("story.return.overflow"), { n: amount }),
          parts: [{ icon: line("full"), text: amount }],
        }
      : null;
  return { loot, overflow };
}

/** Le détail d'un combat. `names` : les noms des deux camps d'un combat entre deux autres humains. */
export function battleDetail(
  lang: Lang,
  state: PlayerState,
  report: Report & { readonly battle: Battle },
  names?: { readonly attacker: string; readonly defender: string },
): Detail {
  const land = onLand(state);
  const t = (key: TextKey): string => translate(lang, key);
  const ctx: Ctx = { lang, land, t, n: (value) => formatCount(value, lang) };
  const battle = report.battle;
  const attack = battle.attacker.total;
  const attackShare = Math.round((100 * attack) / Math.max(1, attack + battle.defender.total));
  const foeName = rivalName(state, report.who) || t("reports.someone");
  const nameOf = (id: "attacker" | "defender"): string =>
    names !== undefined ? names[id] : id === battle.mine ? t("battle.you") : foeName;
  const shareFact = (id: "attacker" | "defender", part: number): Fact => {
    const what = t(id === "attacker" ? "battle.attack" : "battle.defense");
    const total = ctx.n(battle[id].total);
    const p = percent(lang, part);
    return {
      label: fillText(t("battle.shareOf"), { what, n: total, p }),
      parts: [{ icon: line(id === "attacker" ? "attack" : "defense"), text: total }, { text: p }],
    };
  };
  const ids = ["attacker", "defender"] as const;
  return {
    share: [shareFact("attacker", attackShare), shareFact("defender", 100 - attackShare)],
    attackShare,
    sides: ids.map((id) => sideOf(ctx, battle, id, nameOf(id), names !== undefined)),
    ...lootFacts(ctx, report, !report.won && battle.mine !== "attacker"),
    simulated: ids.some((id) => battle[id].troops.length === 0 && id !== battle.mine),
  };
}

/** Toutes les icônes du détail, pour la légende de l'écran qui le montre. */
export function detailIcons(detail: Detail): (FactIcon | "level")[] {
  const facts = [
    ...detail.share,
    ...detail.sides.flatMap((side) => [
      side.head,
      ...side.lines,
      ...(side.empty === null ? [] : [side.empty]),
      ...side.losses,
    ]),
    ...(detail.loot === null ? [] : [detail.loot]),
    ...(detail.overflow === null ? [] : [detail.overflow]),
  ];
  const columns = detail.sides.flatMap((side) =>
    side.troops.length === 0
      ? []
      : [
          ...side.troops.map((entry) => troopIcon(entry.troop)),
          ...COLUMNS(side.id).flatMap(([, icon]) => (icon === null ? [] : [line(icon)])),
        ],
  );
  return [...factIcons(facts), ...columns];
}

/** Les règles du combat, et d'où vient la force d'un organisme simulé : dans la légende. */
export function detailRules(lang: Lang, battle: Battle, simulated: boolean): string[] {
  const t = (key: TextKey): string => translate(lang, key);
  const rules = fillText(
    t(battle.mine === "attacker" ? "battle.rules.raid" : "battle.rules.defense"),
    battleRuleNumbers(),
  );
  return simulated ? [rules, t("battle.simulated")] : [rules];
}
