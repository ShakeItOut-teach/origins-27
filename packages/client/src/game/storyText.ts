/**
 * Ce que dit chaque image d'un récit (ADR 0144) : une ou deux phrases courtes, tirées du rapport.
 * La clé reprend la phrase du rapport de combat (`battle.key.*`) : elle dit pourquoi, sans hasard.
 */
import { onLand, rivalName } from "@o27/core";
import type { Battle, BattleTroop, PlayerState, Report } from "@o27/core";
import type { TextKey } from "@o27/data";
import { battleKey } from "./battleKey";
import { formatCoords } from "./coords";
import type { BattleReport } from "./reportText";
import { landWordKey } from "./eventNames";
import { fillText } from "./researchTree";
import type { Story, StoryHero, StoryStep } from "./story";
import { formatAmount, formatCount, pluralForm, translate } from "./text";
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

/** « Chasseuse : 4, Porteuse : 2 et Cuirassée : 1 » : les trois sortes les plus nombreuses. */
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
  // Les virgules, le « et » : tout vient des textes, rien n'est collé dans le code (F-07).
  const head = parts.reduce((a, b) => fillText(t("story.comma"), { a, b }));
  return fillText(t("story.and"), { a: head, b: last });
}

/** Le nom de l'autre camp, comme dans le titre du rapport. */
function foeName(ctx: Ctx): string {
  if (ctx.report.kind === "leviathan") return ctx.t("story.kind.leviathan");
  return rivalName(ctx.state, ctx.report.who) || ctx.t("reports.someone");
}

/** Combien de cellules filles en tout : le verbe s'accorde à ce nombre. */
function cellCount(troops: readonly BattleTroop[]): number {
  return troops.reduce((sum, entry) => sum + entry.count, 0);
}

function approach(ctx: Ctx): string[] {
  const { story, t } = ctx;
  const name = foeName(ctx);
  const troops = story.side === "defense" ? story.theirs : story.mine;
  const form = pluralForm(cellCount(troops), ctx.lang);
  const lines = [
    story.side === "defense" && troops.length === 0
      ? fillText(t("story.approach.defenseUnseen"), { name })
      : fillText(t(`story.approach.${story.side}.${form}`), { name }),
  ];
  if (troops.length > 0) {
    lines.push(fillText(t("story.troopLine"), { list: troopList(ctx.lang, troops) }));
  }
  const at = ctx.battle.foeAt;
  if (at !== undefined && (ctx.report.kind === "raid" || ctx.report.kind === "defense")) {
    lines.push(t(`reports.foeAt.${ctx.report.kind}`).replace("{at}", formatCoords(ctx.lang, at)));
  }
  return lines;
}

/** Un héros nommé : son nom, son niveau, ce qu'il a ajouté (ADR 0146). */
function heroLine(ctx: Ctx, key: TextKey, hero: StoryHero): string {
  return fillText(ctx.t(key), {
    hero: ctx.t(`hero.${hero.hero}.name`),
    level: ctx.n(hero.level),
    p: ctx.n(hero.percent),
  });
}

function clash(ctx: Ctx): string[] {
  const { story, t, n } = ctx;
  const key =
    story.side === "escort"
      ? "story.clash.escort"
      : story.side === "defense"
        ? "story.clash.defense"
        : "story.clash.attack";
  const lines = [fillText(t(key), { a: n(story.attack), d: n(story.defense) })];
  // Le héros d'en face, si le rapport le garde : en défense, celui qui menait l'attaque.
  const foe = story.foeHero;
  if (foe !== null && (story.side === "raid" || story.side === "defense")) {
    lines.push(heroLine(ctx, `story.clash.foeHero.${story.side}`, foe));
  }
  return lines;
}

/** Ce que comptaient la membrane et la Paroi, avec le niveau de la Paroi quand le rapport le sait. */
function wallLines(ctx: Ctx, wall: NonNullable<Story["wall"]>): string[] {
  const { t, n } = ctx;
  const v = n(wall.value);
  if (wall.level === null) {
    const line = t(landWordKey(onLand(ctx.state), "battle.line.wall"));
    return [
      fillText(t("story.key.wall"), { line, v }),
      ...(wall.needed ? [t("story.key.wallNeeded")] : []),
    ];
  }
  if (wall.level === 0) {
    return [
      fillText(t("story.key.membrane"), { v }),
      ...(wall.needed ? [t("story.key.membraneNeeded")] : []),
    ];
  }
  const head = fillText(t("story.key.wallLevel"), {
    wall: t("organelle.wall.name"),
    level: n(wall.level),
    v,
  });
  return [head, ...(wall.needed ? [t("story.key.wallNeeded")] : [])];
}

/** La clé : la phrase du rapport de combat, ce qui a pesé, et ce qui aurait suffi. */
function key(ctx: Ctx): string[] {
  const { story, t, n } = ctx;
  const { key: head, tips } = battleKey(ctx.lang, ctx.battle, t);
  const lines = [head];
  const decisive = story.decisive;
  if (decisive !== null && story.mine.length > 1) {
    const form = pluralForm(decisive.count, ctx.lang);
    lines.push(
      fillText(t(`story.key.decisive.${form}`), {
        troop: t(`troop.${decisive.troop}.name`),
        v: n(decisive.value),
      }),
    );
    if (decisive.needed) lines.push(t(`story.key.decisiveNeeded.${form}`));
  }
  if (story.wall !== null) lines.push(...wallLines(ctx, story.wall));
  // Le héros du joueur, seulement si le rapport le garde (ADR 0146).
  if (story.hero !== null && (story.side === "raid" || story.side === "defense")) {
    lines.push(heroLine(ctx, `story.key.hero.${story.side}`, story.hero));
  }
  return [...lines, ...tips];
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

/** Les cellules filles perdues, accordées au nombre selon la règle de pluriel de la langue. */
export function lostCells(lang: Lang, n: number): string {
  return fillText(translate(lang, `reports.cells.${pluralForm(n, lang)}`), {
    n: formatCount(n, lang),
  });
}

/** « Attaque · il y a 12 min » : la sorte du rapport et son heure. */
export function storyWhen(lang: Lang, kind: Report["kind"], ago: string): string {
  return fillText(translate(lang, "story.when"), {
    kind: translate(lang, `story.kind.${kind}`),
    ago,
  });
}
