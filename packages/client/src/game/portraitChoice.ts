import { figureGap, outlineGap, shownPortrait, titleLineage } from "@o27/core";
import type { PlayerState, PortraitGap } from "@o27/core";
import { HERO_IDS, HERO_NAME_KEYS, WATER_IDS } from "@o27/data";
import type { FigureId, Order, OutlineId, Portrait, TextKey, WaterId } from "@o27/data";
import { outlineLabel, waterLabel } from "./portrait-stats";
import type { Rubric, Tab } from "./tabs";
import { isVisible } from "./unlock";

export const PORTRAIT_PARTS = ["figure", "water", "outline"] as const;
export type PortraitPart = (typeof PORTRAIT_PARTS)[number];

export interface PortraitLook {
  readonly figure: FigureId | null;
  readonly water: WaterId;
  readonly outline: OutlineId;
}

export interface PortraitChoice {
  readonly id: string;
  readonly name: TextKey;
  readonly look: PortraitLook;
  readonly wanted: Portrait | null;
  readonly chosen: boolean;
  readonly gap: PortraitGap | null;
}

export interface ToldGap {
  readonly part: PortraitPart;
  readonly id: string;
}

const HIDDEN_APEX = "apex";

function figureChoices(state: PlayerState): PortraitChoice[] {
  const shown = shownPortrait(state);
  const choice = (figure: FigureId, name: TextKey): PortraitChoice => {
    const gap = figureGap(state, figure);
    return {
      id: figure,
      name,
      look: { figure, water: gap === null ? shown.water : "night", outline: "membrane" },
      wanted: { ...shown, figure },
      chosen: shown.figure === figure,
      gap,
    };
  };
  const heroes = HERO_IDS.map((hero) => choice(hero, HERO_NAME_KEYS[hero]));
  const title = titleLineage(state);
  const hidden: PortraitChoice = {
    id: HIDDEN_APEX,
    name: "genes.apex.title",
    look: { figure: null, water: "night", outline: "ferns" },
    wanted: null,
    chosen: false,
    gap: { kind: "title" },
  };
  return [
    choice("cell", "portrait.own"),
    ...(title === null ? [] : [choice(title, `lineage.${title}.name`)]),
    ...heroes,
    ...(title === null && isVisible("apexRace", state.tier) ? [hidden] : []),
  ];
}

function waterChoices(state: PlayerState): PortraitChoice[] {
  const shown = shownPortrait(state);
  return WATER_IDS.map((water) => ({
    id: water,
    name: waterLabel(water),
    look: { figure: shown.figure, water, outline: "membrane" },
    wanted: { ...shown, water },
    chosen: shown.water === water,
    gap: null,
  }));
}

function shownOutlines({ tier }: PlayerState): readonly (readonly [OutlineId, boolean])[] {
  return [
    ["membrane", true],
    ["cilia", true],
    ["cuirass", isVisible("defense", tier)],
    ["ferns", isVisible("apexRace", tier)],
  ];
}

function outlineChoices(state: PlayerState): PortraitChoice[] {
  const shown = shownPortrait(state);
  return shownOutlines(state).flatMap(([outline, open]) => {
    const gap = outlineGap(state, outline);
    if (gap !== null && !open) return [];
    const choice: PortraitChoice = {
      id: outline,
      name: outlineLabel(outline),
      look: { figure: null, water: "night", outline },
      wanted: { ...shown, outline },
      chosen: shown.outline === outline,
      gap,
    };
    return [choice];
  });
}

const CHOICES: Readonly<Record<PortraitPart, (state: PlayerState) => PortraitChoice[]>> = {
  figure: figureChoices,
  water: waterChoices,
  outline: outlineChoices,
};

function ownFirst(choices: readonly PortraitChoice[]): PortraitChoice[] {
  const own = choices.filter(({ gap }) => gap === null);
  return [...own, ...choices.filter(({ gap }) => gap !== null)];
}

export function portraitChoices(state: PlayerState, part: PortraitPart): PortraitChoice[] {
  return ownFirst(CHOICES[part](state));
}

export function partLook(state: PlayerState, part: PortraitPart): PortraitLook {
  const { figure, water, outline } = shownPortrait(state);
  if (part === "figure") return { figure, water, outline: "membrane" };
  if (part === "water") return { figure: null, water, outline: "membrane" };
  return { figure: null, water: "night", outline };
}

export function refusedGap(state: PlayerState, order: Order): ToldGap | "lost" | null {
  if (order.type !== "choosePortrait") return null;
  const told = [
    { part: "figure", id: order.figure },
    { part: "outline", id: order.outline },
  ] as const;
  const missing = ({ part, id }: ToldGap): boolean =>
    portraitChoices(state, part).some((choice) => choice.id === id && choice.gap !== null);
  return told.find(missing) ?? "lost";
}

export interface GapTold {
  readonly text: TextKey;
  readonly path: TextKey;
  readonly to: readonly [Tab, Rubric];
}

export function gapTold({ kind }: PortraitGap, part: PortraitPart): GapTold {
  switch (kind) {
    case "hero":
      return { text: "portrait.gap.hero", path: "portrait.path.hero", to: ["cell", "chests"] };
    case "repelled":
      return {
        text: "portrait.gap.repelled",
        path: "portrait.path.repelled",
        to: ["stories", "defense"],
      };
    case "title":
      return {
        text: part === "figure" ? "portrait.gap.title" : "portrait.gap.ferns",
        path: "landRank.goApex",
        to: ["season", "apex"],
      };
  }
}
