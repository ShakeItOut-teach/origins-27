import { z } from "zod/mini";
import { HERO_IDS } from "./heroes";
import type { HeroId } from "./heroes";
import { APEX_LINEAGES } from "./ids";
import { PIGMENT_IDS } from "./pigments";

export const FIGURE_IDS = ["cell", ...HERO_IDS, ...APEX_LINEAGES] as const;
export type FigureId = (typeof FIGURE_IDS)[number];

export function isHeroFigure(figure: FigureId): figure is HeroId {
  return HERO_IDS.some((id) => id === figure);
}

export const WATER_IDS = ["night", ...PIGMENT_IDS] as const;
export type WaterId = (typeof WATER_IDS)[number];

export const OUTLINE_IDS = ["membrane", "cilia", "cuirass", "ferns"] as const;
export type OutlineId = (typeof OUTLINE_IDS)[number];

const WORDS = {
  figure: z.enum(FIGURE_IDS),
  water: z.enum(WATER_IDS),
  outline: z.enum(OUTLINE_IDS),
};

export const PortraitSchema = z.readonly(z.strictObject(WORDS));
export type Portrait = z.infer<typeof PortraitSchema>;

export const PortraitOrderSchema = z.strictObject({
  type: z.literal("choosePortrait"),
  ...WORDS,
});

export const PLAIN_PORTRAIT: Portrait = PortraitSchema.parse({
  figure: "cell",
  water: "night",
  outline: "membrane",
});

export const PortraitRulesSchema = z.strictObject({
  cuirassRepelled: z.int().check(z.positive()),
});
export type PortraitRules = z.infer<typeof PortraitRulesSchema>;

export const PORTRAIT: PortraitRules = PortraitRulesSchema.parse({ cuirassRepelled: 10 });

export const PORTRAIT_GESTURES = [
  "profileOpen",
  "settingsOpen",
  "portraitLocked",
  "portraitPath",
  "playerOpen",
  "playerMap",
  "nameEdit",
] as const;

export function portraitGesture<Kind extends keyof Portrait>(
  kind: Kind,
  word: Portrait[Kind],
): string {
  const parts = word.split("-").map((part) => part.charAt(0).toUpperCase() + part.slice(1));
  return `${kind}${parts.join("")}`;
}

export function portraitGestures(portrait: Portrait): string[] {
  return [
    portraitGesture("figure", portrait.figure),
    portraitGesture("water", portrait.water),
    portraitGesture("outline", portrait.outline),
  ];
}
