/**
 * Un rapport dit en icônes et en chiffres (ADR 0146, règle G-60) : chaque phrase devient un fait,
 * une icône et son chiffre à l'écran, la phrase entière gardée pour les lecteurs d'écran. La
 * légende de l'écran se tire des faits qu'il montre : chaque icône vue y est nommée, aucune autre.
 */
import type { OceanCell, Report } from "@o27/core";
import { RESOURCE_IDS } from "@o27/data";
import type { OrganelleId, ResourceId, TextKey, TroopId } from "@o27/data";
import { formatCoords } from "./coords";
import type { CutSide } from "./cutTargets";
import { fillText, formatAmount, formatCount, formatSigned, levelOutOf, translate } from "./text";
import type { Lang } from "./text";

/** Les icônes au trait d'un rapport (`ui/LineIcon.tsx`) : chacune dit un seul rôle (G-04). */
export type FactLine =
  | ResourceId
  | "attack"
  | "defense"
  | "won"
  | "beaten"
  | "cell"
  | "cells"
  | "fallen"
  | "spared"
  | "loot"
  | "full"
  | "spy"
  | "total"
  | "protection"
  | "place"
  | "gap"
  | "key"
  | "strike"
  | "heroes"
  | "ally"
  | "share"
  | "weakened"
  | "harvest"
  | "famine"
  | "turnback"
  | "approach"
  | "clash"
  | "homeward"
  | "cycle"
  | "march"
  | "after"
  | "table"
  // Les héros, les coffres et les recherches (G-60, lot de l'interface) : mêmes dessins partout.
  | "chest"
  | "amber"
  | "star"
  | "heroCells"
  | "levelUp"
  | "devour"
  | "done"
  | "then"
  | "list"
  | "time"
  | "boost"
  | "rank"
  | "guaranteed"
  | "unique"
  | "tap"
  | "storage"
  | "upkeep"
  | "carry"
  | "build"
  | "price"
  // G-60 partout : la Cellule, ses fiches et sa file.
  | "clock"
  | "queue"
  | "remove"
  | "depth"
  // L'entraide de l'alliance.
  | "members"
  | "near"
  | "give"
  | "credits"
  | "officer"
  // L'en-tête : le jour de la saison, l'énergie, la puissance.
  | "day"
  | "energy"
  | "power"
  | "route"
  // La prévision d'un combat : le plus petit groupe qui gagne, ajouter ce qui manque, l'incertain.
  | "fit"
  | "add"
  | "maybe";

/**
 * Une icône d'un fait : au trait, ou la gravure d'une cellule fille, de la Paroi, d'un organite ;
 * ou la forme d'un camp, celle de la pastille de la carte, jamais une icône au trait (G-57, ADR 0152).
 */
export type FactIcon =
  | { readonly kind: "line"; readonly name: FactLine }
  | { readonly kind: "troop"; readonly id: TroopId }
  | { readonly kind: "wall" }
  | { readonly kind: "organelle"; readonly id: OrganelleId }
  | { readonly kind: "side"; readonly side: CutSide };

/** Un morceau d'un fait : une icône, un chiffre, un nom propre, un niveau en pilule (G-06). */
export interface FactPart {
  readonly icon?: FactIcon;
  /** Un chiffre, en Plex Mono. */
  readonly text?: string;
  /** Un nom propre (un rival, un héros), dans la police du texte. */
  readonly name?: string;
  readonly level?: number;
  /** Le niveau et le plus haut, écrits dans la même pilule (« 3/20 », `levelOf`). */
  readonly levelShown?: string;
}

/** Ce que voit le joueur (`parts`) et ce qu'entend un lecteur d'écran (`label`, la phrase). */
export interface Fact {
  readonly label: string;
  readonly parts: readonly FactPart[];
}

export const line = (name: FactLine): FactIcon => ({ kind: "line", name });
export const troopIcon = (id: TroopId): FactIcon => ({ kind: "troop", id });
export const WALL: FactIcon = { kind: "wall" };
export const organelleIcon = (id: OrganelleId): FactIcon => ({ kind: "organelle", id });
export const sideShape = (side: CutSide): FactIcon => ({ kind: "side", side });

/** Ce que dit la légende pour chaque icône au trait : son nom, et ce que dit son chiffre. */
const LEGEND: Readonly<Record<Exclude<FactLine, ResourceId>, TextKey>> = {
  attack: "legend.attack",
  defense: "legend.defense",
  won: "legend.won",
  beaten: "legend.beaten",
  cell: "legend.cell",
  cells: "legend.cells",
  fallen: "legend.fallen",
  spared: "legend.spared",
  loot: "legend.loot",
  full: "legend.full",
  spy: "legend.spy",
  total: "legend.total",
  protection: "legend.protection",
  place: "legend.place",
  gap: "legend.gap",
  key: "legend.key",
  strike: "legend.strike",
  heroes: "legend.heroes",
  ally: "legend.ally",
  share: "legend.share",
  weakened: "legend.weakened",
  harvest: "legend.harvest",
  famine: "legend.famine",
  turnback: "legend.turnback",
  approach: "story.step.approach",
  clash: "story.step.clash",
  homeward: "story.step.return",
  cycle: "autoHarvest.name",
  march: "map.layer.marches",
  after: "story.step.after",
  table: "story.detail",
  chest: "legend.chest",
  amber: "legend.amber",
  star: "legend.star",
  heroCells: "legend.heroCells",
  levelUp: "legend.levelUp",
  devour: "legend.devour",
  done: "legend.done",
  then: "legend.next",
  list: "hero.chances",
  time: "legend.time",
  boost: "legend.boost",
  rank: "legend.rank",
  guaranteed: "legend.guaranteed",
  unique: "legend.unique",
  tap: "stat.tapYield",
  storage: "stat.storage",
  upkeep: "stat.upkeep",
  carry: "stat.carry",
  build: "legend.build",
  price: "legend.price",
  route: "legend.travel",
  clock: "legend.clock",
  queue: "legend.queue",
  remove: "legend.remove",
  depth: "legend.depth",
  members: "legend.members",
  near: "legend.near",
  give: "legend.give",
  credits: "label.credits",
  officer: "legend.officer",
  day: "legend.day",
  energy: "label.energy",
  power: "rub.power",
  fit: "cut.fore.justEnough",
  add: "cut.fore.add",
  maybe: "cut.fore.maybe",
};

/** Les mots d'un écran pour une icône, quand le sens reste mais que la phrase change (G-04). */
export type LegendWords = Partial<Readonly<Record<Exclude<FactLine, ResourceId>, TextKey>>>;

function isResource(name: FactLine): name is ResourceId {
  return (RESOURCE_IDS as readonly string[]).includes(name);
}

/** Une ligne de la légende : l'icône (ou une pilule de niveau) et ce qu'elle veut dire. */
export interface LegendEntry {
  readonly id: string;
  readonly icon: FactIcon | null;
  readonly text: string;
  /** Une marque tapée plutôt qu'une icône (le « + » d'une case prête, G-07). */
  readonly mark?: string;
}

function iconId(icon: FactIcon): string {
  if (icon.kind === "line") return icon.name;
  if (icon.kind === "organelle") return `organelle-${icon.id}`;
  if (icon.kind === "side") return `side-${icon.side}`;
  return icon.kind === "troop" ? `troop-${icon.id}` : "wall";
}

function iconText(
  lang: Lang,
  icon: FactIcon,
  t: (key: TextKey) => string,
  words: LegendWords,
): string {
  if (icon.kind === "wall") return t("battle.line.wall");
  if (icon.kind === "troop") return t(`troop.${icon.id}.name`);
  if (icon.kind === "organelle") return t(`organelle.${icon.id}.name`);
  if (icon.kind === "side") return t(`cut.legend.${icon.side}`);
  if (isResource(icon.name)) return t(`resource.${icon.name}`);
  return translate(lang, words[icon.name] ?? LEGEND[icon.name]);
}

/**
 * La légende d'un écran : chaque icône qu'il montre, une fois, dans l'ordre où elle paraît, puis
 * la pilule du niveau s'il y en a une. `t` traduit avec les mots de la terre ferme s'il le faut ;
 * `words` donne les mots d'un écran pour une icône (le sens, lui, ne change pas, G-04).
 */
export function legendOf(
  lang: Lang,
  icons: readonly (FactIcon | "level")[],
  t: (key: TextKey) => string = (key) => translate(lang, key),
  words: LegendWords = {},
): LegendEntry[] {
  const entries = new Map<string, LegendEntry>();
  for (const icon of icons) {
    if (icon === "level") continue;
    const id = iconId(icon);
    if (!entries.has(id)) entries.set(id, { id, icon, text: iconText(lang, icon, t, words) });
  }
  const found = [...entries.values()];
  return icons.includes("level")
    ? [...found, { id: "level", icon: null, text: t("label.level") }]
    : found;
}

/** Les icônes et les niveaux montrés par ces faits, dans l'ordre. */
export function factIcons(facts: readonly Fact[]): (FactIcon | "level")[] {
  return facts.flatMap((fact) =>
    fact.parts.flatMap((part) => [
      ...(part.icon === undefined ? [] : [part.icon]),
      ...(part.level === undefined ? [] : ["level" as const]),
    ]),
  );
}

/** « +12 », « −3 », « 0 » : un chiffre signé, ses signes pris aux textes (F-07). */
export function signed(
  lang: Lang,
  value: number,
  text = formatCount(Math.abs(value), lang),
): string {
  if (value === 0) return text;
  return fillText(translate(lang, value > 0 ? "amount.plus" : "amount.minus"), { n: text });
}

/** Un niveau sur le plus haut, en pilule : « 3/20 », le signe pris aux textes (F-07). */
export function levelOf(lang: Lang, level: number, max: number): FactPart {
  return { level, levelShown: levelOutOf(lang, level, max) };
}

/** « 12 % » : un pour cent, l'espace insécable venue des textes. */
export function percent(lang: Lang, value: number): string {
  return fillText(translate(lang, "stats.percent"), { n: formatCount(value, lang) });
}

/** Ce rapport raconte-t-il une perte de réserves plutôt qu'un gain ? Une défense ou un Léviathan perdus. */
export function isTaken(report: Pick<Report, "won" | "kind">): boolean {
  return !report.won && (report.kind === "defense" || report.kind === "leviathan");
}

/** Chaque ressource gagnée (+) ou prise (−) par un rapport, à son signe (G-09) ; rien de vide. */
export function lootValues(
  lang: Lang,
  report: Pick<Report, ResourceId>,
  taken: boolean,
): (readonly [ResourceId, string])[] {
  return RESOURCE_IDS.filter((id) => report[id] > 0).map((id) => [
    id,
    formatSigned(taken ? -report[id] : report[id], lang),
  ]);
}

/** Le butin en icônes : chaque ressource et sa valeur signée. */
export function lootParts(
  lang: Lang,
  report: Pick<Report, ResourceId>,
  taken: boolean,
): FactPart[] {
  return lootValues(lang, report, taken).map(([id, text]) => ({ icon: line(id), text }));
}

/** Ce que la réserve pleine a laissé (`lost`, en millionièmes) ; `null` : rien de laissé. */
export function overflowFact(lang: Lang, lost: number): Fact | null {
  if (lost <= 0) return null;
  const amount = formatAmount(lost, lang);
  return {
    label: fillText(translate(lang, "story.return.overflow"), { n: amount }),
    parts: [{ icon: line("full"), text: amount }],
  };
}

/**
 * Où était l'autre camp : l'icône du lieu et ses coordonnées ; `said` est la phrase à trou `{at}`
 * déjà traduite (la courte du récit, la longue du détail).
 */
export function placeFact(lang: Lang, said: string, at: OceanCell): Fact {
  const where = formatCoords(lang, at);
  return { label: fillText(said, { at: where }), parts: [{ icon: line("place"), text: where }] };
}
