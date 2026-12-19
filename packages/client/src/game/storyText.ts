/**
 * Ce que dit chaque image d'un récit (ADR 0144) : une ou deux phrases courtes, tirées du rapport.
 * La clé reprend la phrase du rapport de combat (`battle.key.*`) : elle dit pourquoi, sans hasard.
 */
import { battleAdvice, onLand, rivalName } from "@o27/core";
import type { Battle, BattleTroop, PlayerState, Report } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { TextKey } from "@o27/data";
import { formatCoords } from "./coords";
import type { BattleReport } from "./reportText";
import { landWordKey } from "./eventNames";
import { fillText } from "./researchTree";
import type { Story, StoryStep } from "./story";
import { formatAmount, formatCount, translate } from "./text";
import type { Lang } from "./text";

const RESOURCES = ["sugar", "bricks", "proteins"] as const;

interface Ctx {
  readonly lang: Lang;
  readonly state: PlayerState;
  readonly report: Report;
  readonly battle: Battle;
  readonly story: Story;
  readonly t: (key: TextKey) => string;
  readonly n: (value: number) => string;
}

/** « 4 Chasseuse, 2 Porteuse et 1 Cuirassée » : les trois sortes les plus nombreuses. */
export function troopList(lang: Lang, troops: readonly BattleTroop[]): string {
  const t = (key: TextKey): string => translate(lang, key);
  const parts = troops.slice(0, 3).map((entry) =>
    fillText(t("story.troops"), {
      n: formatCount(entry.count, lang),
      troop: t(`troop.${entry.troop}.name`),
    }),
  );
  if (parts.length < 2) return parts[0] ?? "";
  const last = parts.pop() ?? "";
  return fillText(t("story.and"), { a: parts.join(", "), b: last });
}

/** Le nom de l'autre camp, comme dans le titre du rapport. */
function foeName(ctx: Ctx): string {
  if (ctx.report.kind === "leviathan") return ctx.t("story.kind.leviathan");
  return rivalName(ctx.state, ctx.report.who) || ctx.t("reports.someone");
}

function approach(ctx: Ctx): string[] {
  const { story, t } = ctx;
  const name = foeName(ctx);
  const lines: string[] = [];
  if (story.side === "defense") {
    const key = story.theirs.length > 0 ? "story.approach.defense" : "story.approach.defenseUnseen";
    lines.push(fillText(t(key), { name, troops: troopList(ctx.lang, story.theirs) }));
  } else {
    const key = `story.approach.${story.side}` as const;
    lines.push(fillText(t(key), { name, troops: troopList(ctx.lang, story.mine) }));
  }
  const at = ctx.battle.foeAt;
  if (at !== undefined && (ctx.report.kind === "raid" || ctx.report.kind === "defense")) {
    lines.push(t(`reports.foeAt.${ctx.report.kind}`).replace("{at}", formatCoords(ctx.lang, at)));
  }
  return lines;
}

function clash(ctx: Ctx): string[] {
  const { story, t, n } = ctx;
  const key =
    story.side === "escort"
      ? "story.clash.escort"
      : story.side === "defense"
        ? "story.clash.defense"
        : "story.clash.attack";
  return [fillText(t(key), { a: n(story.attack), d: n(story.defense) })];
}

/** La clé : la phrase du rapport de combat, ce qui a pesé, et ce qui aurait suffi. */
function key(ctx: Ctx): string[] {
  const { story, t, n, battle } = ctx;
  const advice = battleAdvice(battle);
  const raid = battle.mine === "attacker";
  const lines = [
    fillText(t(`battle.key.${raid ? "raid" : "defense"}${advice.won ? "Won" : "Lost"}`), {
      a: n(story.attack),
      d: n(story.defense),
      m: n(advice.margin),
      p: advice.marginPercent,
    }),
  ];
  const decisive = story.decisive;
  if (decisive !== null && story.mine.length > 1) {
    lines.push(
      fillText(t("story.key.decisive"), {
        troop: t(`troop.${decisive.troop}.name`),
        v: n(decisive.value),
      }),
    );
    if (decisive.needed) lines.push(t("story.key.decisiveNeeded"));
  }
  if (story.wall !== null) {
    const line = t(landWordKey(onLand(ctx.state), "battle.line.wall"));
    lines.push(fillText(t("story.key.wall"), { line, v: n(story.wall.value) }));
    if (story.wall.needed) lines.push(t("story.key.wallNeeded"));
  }
  if (!advice.won && advice.troop !== null) {
    lines.push(
      fillText(t(raid ? "battle.advice.troops" : "battle.advice.home"), {
        n: n(advice.troopCount),
        troop: t(`troop.${advice.troop}.name`),
      }),
    );
  }
  if (!advice.won && advice.troop === null && !raid) lines.push(t("battle.advice.none"));
  if (advice.strikeWouldWin) {
    lines.push(fillText(t("battle.advice.strike"), { p: BALANCE.rivals.raid.strikeAttackPercent }));
  }
  return lines;
}

/** Le retour d'une attaque ou d'une chasse : le butin, les pertes, ce qui n'a pas tenu. */
function homeward(ctx: Ctx): string[] {
  const { story, report, t, n } = ctx;
  const loot = RESOURCES.some((id) => report[id] > 0);
  const lines = [t(loot ? "story.return.loot" : "story.return.empty")];
  lines.push(
    story.lost > 0
      ? fillText(t("story.return.lost"), { n: n(story.lost) })
      : t("story.return.none"),
  );
  if (report.lost > 0) {
    lines.push(fillText(t("story.return.overflow"), { n: formatAmount(report.lost, ctx.lang) }));
  }
  return lines;
}

/** Après une défense : ce qui a été pris, ou rien, et les pertes. */
function after(ctx: Ctx): string[] {
  const { story, t, n } = ctx;
  const escort = story.side === "escort";
  const head = story.won
    ? t(escort ? "story.after.escortHeld" : "story.after.held")
    : t(escort ? "story.after.escortTaken" : "story.after.taken");
  return [
    head,
    story.lost > 0
      ? fillText(t("story.return.lost"), { n: n(story.lost) })
      : t("story.return.none"),
  ];
}

const STEP_TEXT: Readonly<Record<StoryStep, (ctx: Ctx) => string[]>> = {
  approach,
  clash,
  key,
  return: homeward,
  after,
};

/** Les phrases d'une image du récit. */
export function storyLines(
  lang: Lang,
  state: PlayerState,
  report: BattleReport,
  story: Story,
  step: StoryStep,
): string[] {
  const battle = report.battle;
  const t = (textKey: TextKey): string => translate(lang, landWordKey(onLand(state), textKey));
  const n = (value: number): string => formatCount(value, lang);
  return STEP_TEXT[step]({ lang, state, report, battle, story, t, n });
}

/** « Attaque · il y a 12 min » : la sorte du rapport et son heure. */
/** Les cellules filles perdues, accordées au nombre selon la règle de pluriel de la langue. */
export function lostCells(lang: Lang, n: number): string {
  const rule = new Intl.PluralRules(lang === "fr" ? "fr-FR" : "en-GB");
  const key = rule.select(n) === "one" ? "reports.cells.one" : "reports.cells.other";
  return fillText(translate(lang, key), { n: formatCount(n, lang) });
}

export function storyWhen(lang: Lang, kind: Report["kind"], ago: string): string {
  return fillText(translate(lang, "story.when"), {
    kind: translate(lang, `story.kind.${kind}`),
    ago,
  });
}
