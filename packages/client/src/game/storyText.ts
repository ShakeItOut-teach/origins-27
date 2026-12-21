/**
 * Ce que dit chaque image d'un récit (ADR 0144), en icônes et en chiffres (ADR 0146, G-60) :
 * chaque fait garde sa phrase, tirée du rapport, pour les lecteurs d'écran. La clé reprend la
 * phrase du rapport de combat (`battle.key.*`) : elle dit pourquoi, sans hasard.
 */
import { onLand } from "@o27/core";
import type { Battle, BattleTroop, PlayerState, Report } from "@o27/core";
import { RESOURCE_IDS } from "@o27/data";
import type { TextKey } from "@o27/data";
import { battleKey } from "./battleKey";
import { formatCoords } from "./coords";
import { WALL, isTaken, line, lootParts, overflowFact, percent, signed, troopIcon } from "./facts";
import type { Fact, FactLine, FactPart } from "./facts";
import { nameOf } from "./reportText";
import type { BattleReport } from "./reportText";
import { landWordKey } from "./eventNames";
import { STORY_TROOPS } from "./story";
import type { Story, StoryHero, StoryStep } from "./story";
import { fillText, formatCount, pluralForm, translate } from "./text";
import type { Lang } from "./text";

interface Ctx {
  readonly lang: Lang;
  readonly state: PlayerState;
  readonly report: Report;
  readonly battle: Battle;
  readonly story: Story;
  readonly t: (key: TextKey) => string;
  readonly n: (value: number) => string;
}

/** « A, B et C » : la liste dite par les textes ; les virgules, le « et », rien de collé (F-07). */
export function listText(lang: Lang, parts: readonly string[]): string {
  const t = (key: TextKey): string => translate(lang, key);
  if (parts.length < 2) return parts[0] ?? "";
  const head = parts.slice(0, -1).reduce((a, b) => fillText(t("story.comma"), { a, b }));
  return fillText(t("story.and"), { a: head, b: parts.at(-1) ?? "" });
}

/** « Chasseuse : 4, Porteuse : 2 et Cuirassée : 1 » : les sortes les plus nombreuses du récit. */
export function troopsSaid(lang: Lang, troops: readonly BattleTroop[]): string {
  const t = (key: TextKey): string => translate(lang, key);
  return listText(
    lang,
    troops.slice(0, STORY_TROOPS).map((entry) =>
      fillText(t("story.troops"), {
        n: formatCount(entry.count, lang),
        troop: t(`troop.${entry.troop}.name`),
      }),
    ),
  );
}

/** L'icône du titre de chaque image (ADR 0146) : son nom est dit à voix haute. */
export const STEP_ICON: Readonly<Record<StoryStep, FactLine>> = {
  approach: "approach",
  clash: "clash",
  key: "key",
  return: "homeward",
  after: "after",
};

/** Le nom de l'autre camp, comme dans le titre du rapport. */
function foeName(ctx: Ctx): string {
  return nameOf(ctx.lang, ctx.state, ctx.report) ?? ctx.t("reports.someone");
}

/** Combien de cellules filles en tout : le verbe s'accorde à ce nombre. */
function cellCount(troops: readonly BattleTroop[]): number {
  return troops.reduce((sum, entry) => sum + entry.count, 0);
}

/** Chaque sorte de cellule fille, gravée, et son nombre : les trois premières, comme la phrase. */
function troopParts(ctx: Ctx, troops: readonly BattleTroop[]): FactPart[] {
  return troops
    .slice(0, STORY_TROOPS)
    .map((entry) => ({ icon: troopIcon(entry.troop), text: ctx.n(entry.count) }));
}

function approach(ctx: Ctx): Fact[] {
  const { story, t } = ctx;
  const name = foeName(ctx);
  const troops = story.side === "defense" ? story.theirs : story.mine;
  const form = pluralForm(cellCount(troops), ctx.lang);
  const head =
    story.side === "defense" && troops.length === 0
      ? fillText(t("story.approach.defenseUnseen"), { name })
      : fillText(t(`story.approach.${story.side}.${form}`), { name });
  const facts: Fact[] = [
    troops.length > 0
      ? {
          label: fillText(t("story.then"), {
            a: head,
            b: fillText(t("story.troopLine"), { list: troopsSaid(ctx.lang, troops) }),
          }),
          parts: troopParts(ctx, troops),
        }
      : { label: head, parts: [{ icon: line("cells") }] },
  ];
  const at = ctx.battle.foeAt;
  if (at !== undefined && (ctx.report.kind === "raid" || ctx.report.kind === "defense")) {
    const where = formatCoords(ctx.lang, at);
    facts.push({
      label: fillText(t(`reports.foeAt.${ctx.report.kind}`), { at: where }),
      parts: [{ icon: line("place"), text: where }],
    });
  }
  return facts;
}

/**
 * Un héros nommé (ADR 0146) : la phrase, et à l'écran son icône, son nom, son niveau en pilule et
 * ce qu'il a ajouté, suivi de l'icône de ce qu'il renforce (l'attaque ou la défense).
 */
function heroFact(ctx: Ctx, key: TextKey, hero: StoryHero, adds: "attack" | "defense"): Fact {
  const name = ctx.t(`hero.${hero.hero}.name`);
  return {
    label: fillText(ctx.t(key), { hero: name, level: ctx.n(hero.level), p: ctx.n(hero.percent) }),
    parts: [
      { icon: line("heroes"), name, level: hero.level },
      { text: signed(ctx.lang, hero.percent, percent(ctx.lang, hero.percent)) },
      { icon: line(adds) },
    ],
  };
}

function clash(ctx: Ctx): Fact[] {
  const { story, t, n } = ctx;
  const key =
    story.side === "escort"
      ? "story.clash.escort"
      : story.side === "defense"
        ? "story.clash.defense"
        : "story.clash.attack";
  const facts: Fact[] = [
    {
      label: fillText(t(key), { a: n(story.attack), d: n(story.defense) }),
      parts: [
        { icon: line("attack"), text: n(story.attack) },
        { icon: line("defense"), text: n(story.defense) },
      ],
    },
  ];
  // Le héros d'en face, si le rapport le garde : en défense, celui qui menait l'attaque.
  const foe = story.foeHero;
  if (foe !== null && (story.side === "raid" || story.side === "defense")) {
    const adds = story.side === "defense" ? "attack" : "defense";
    facts.push(heroFact(ctx, `story.clash.foeHero.${story.side}`, foe, adds));
  }
  return facts;
}

/** Deux phrases à la suite : l'espace qui les sépare vient des textes (F-07). */
function then(ctx: Ctx, a: string, b: TextKey): string {
  return fillText(ctx.t("story.then"), { a, b: ctx.t(b) });
}

/** Ce que comptaient la membrane et la Paroi, avec le niveau de la Paroi quand le rapport le sait. */
function wallFact(ctx: Ctx, wall: NonNullable<Story["wall"]>): Fact {
  const { t, n } = ctx;
  const v = n(wall.value);
  const parts: FactPart[] = [
    wall.level === null ? { icon: WALL } : { icon: WALL, level: wall.level },
    { text: v },
    ...(wall.needed ? [{ icon: line("key") }] : []),
  ];
  if (wall.level === null) {
    const name = t(landWordKey(onLand(ctx.state), "battle.line.wall"));
    const head = fillText(t("story.key.wall"), { line: name, v });
    return { label: wall.needed ? then(ctx, head, "story.key.wallNeeded") : head, parts };
  }
  if (wall.level === 0) {
    const head = fillText(t("story.key.membrane"), { v });
    return { label: wall.needed ? then(ctx, head, "story.key.membraneNeeded") : head, parts };
  }
  const head = fillText(t("story.key.wallLevel"), {
    wall: t("organelle.wall.name"),
    level: n(wall.level),
    v,
  });
  return { label: wall.needed ? then(ctx, head, "story.key.wallNeeded") : head, parts };
}

/** La clé : l'écart, ce qui a pesé, et ce qui aurait suffi. */
function key(ctx: Ctx): Fact[] {
  const { story, t, n } = ctx;
  const { key: head, gap, facts: tips } = battleKey(ctx.lang, ctx.battle, t);
  const facts: Fact[] = [{ label: head, parts: gap }];
  // Des renforts : le camp défendu est celui de l'allié ; ses conseils (sa maison, sa Paroi) ne
  // sont pas ceux du joueur. Seul l'écart se dit.
  if (story.side === "escort") return facts;
  const decisive = story.decisive;
  if (decisive !== null && story.mine.length > 1) {
    const form = pluralForm(decisive.count, ctx.lang);
    const said = fillText(t(`story.key.decisive.${form}`), {
      troop: t(`troop.${decisive.troop}.name`),
      v: n(decisive.value),
    });
    facts.push({
      label: decisive.needed ? then(ctx, said, `story.key.decisiveNeeded.${form}`) : said,
      parts: [
        { icon: troopIcon(decisive.troop), text: n(decisive.value) },
        ...(decisive.needed ? [{ icon: line("key") }] : []),
      ],
    });
  }
  if (story.wall !== null) facts.push(wallFact(ctx, story.wall));
  // Le héros du joueur, seulement si le rapport le garde (ADR 0146).
  if (story.hero !== null && (story.side === "raid" || story.side === "defense")) {
    const adds = story.side === "raid" ? "attack" : "defense";
    facts.push(heroFact(ctx, `story.key.hero.${story.side}`, story.hero, adds));
  }
  return [...facts, ...tips];
}

/** Les cellules filles perdues, ou aucune. */
function lossFact(ctx: Ctx): Fact {
  const lost = ctx.story.lost;
  return {
    label: lost > 0 ? lostCells(ctx.lang, lost) : ctx.t("story.return.none"),
    parts: [{ icon: line("fallen"), text: signed(ctx.lang, -lost) }],
  };
}

/** Les ressources rapportées (+) ou prises (−), à leurs signes (G-09) ; sans rien, le butin à 0. */
function lootOrNothing(ctx: Ctx, taken: boolean): FactPart[] {
  const found = lootParts(ctx.lang, ctx.report, taken);
  return found.length === 0 ? [{ icon: line("loot"), text: ctx.n(0) }] : found;
}

/** Le retour d'une attaque ou d'une chasse : le butin, les pertes, ce qui n'a pas tenu. */
function homeward(ctx: Ctx): Fact[] {
  const { report, t } = ctx;
  const loot = RESOURCE_IDS.some((id) => report[id] > 0);
  const facts: Fact[] = [
    {
      label: t(loot ? "story.return.loot" : "story.return.empty"),
      parts: lootOrNothing(ctx, false),
    },
    lossFact(ctx),
  ];
  const overflow = overflowFact(ctx.lang, report.lost);
  if (overflow !== null) facts.push(overflow);
  return facts;
}

/** Après une défense : ce qui a été pris, ou rien, et les pertes. */
function after(ctx: Ctx): Fact[] {
  const { story, t } = ctx;
  if (story.side === "escort") {
    return [
      {
        label: t(story.won ? "story.after.escortHeld" : "story.after.escortTaken"),
        parts: [{ icon: line("ally") }, { icon: line(story.won ? "won" : "beaten") }],
      },
      lossFact(ctx),
    ];
  }
  return [
    {
      label: t(story.won ? "story.after.held" : "story.after.taken"),
      parts: lootOrNothing(ctx, isTaken(ctx.report)),
    },
    lossFact(ctx),
  ];
}

const STEP_FACTS: Readonly<Record<StoryStep, (ctx: Ctx) => Fact[]>> = {
  approach,
  clash,
  key,
  return: homeward,
  after,
};

/** Les faits d'une image du récit. */
export function storyFacts(
  lang: Lang,
  state: PlayerState,
  report: BattleReport,
  story: Story,
  step: StoryStep,
): Fact[] {
  const battle = report.battle;
  const t = (textKey: TextKey): string => translate(lang, landWordKey(onLand(state), textKey));
  const n = (value: number): string => formatCount(value, lang);
  return STEP_FACTS[step]({ lang, state, report, battle, story, t, n });
}

/** Les phrases d'une image du récit : ce qu'entend un lecteur d'écran. */
export function storyLines(
  lang: Lang,
  state: PlayerState,
  report: BattleReport,
  story: Story,
  step: StoryStep,
): string[] {
  return storyFacts(lang, state, report, story, step).map((fact) => fact.label);
}

/** Les cellules filles perdues, accordées au nombre selon la règle de pluriel de la langue. */
export function lostCells(lang: Lang, n: number): string {
  return fillText(translate(lang, `reports.cells.${pluralForm(n, lang)}`), {
    n: formatCount(n, lang),
  });
}
