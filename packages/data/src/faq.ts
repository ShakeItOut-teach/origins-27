/**
 * Les questions fréquentes de la page « Aide » (ADR 0068, conception des tutos, section 5). Une
 * question s'ouvre avec l'élément d'interface dont elle parle : son palier est lu dans la table
 * de déblocage, jamais recopié (règles B-23 et F-03). Une question sans élément est là dès le
 * début. Leurs textes sont `faq.<id>.q` et `faq.<id>.a` ; un chiffre y entre par un trou de
 * `TUTORIAL_VALUES`.
 */
import { z } from "zod/mini";
import { UI_ELEMENT_IDS } from "./ids";
import type { UiElementId } from "./ids";
import { elementTier } from "./unlocks";

export const FAQ_IDS = [
  "Words",
  "Season",
  "Offline",
  "Off",
  "Boosts",
  "Full",
  "Faster",
  "Starve",
  "Energy",
  "Auto",
  "Attacked",
  "Revenge",
  "Rank",
  "Next",
  "Contest",
] as const;
export type FaqId = (typeof FAQ_IDS)[number];

export interface Faq {
  readonly id: FaqId;
  /** L'élément d'interface dont parle la question ; `null` : elle vaut dès le début. */
  readonly ui: UiElementId | null;
  /** Un lien vers une page du jeu, sous la réponse. */
  readonly link?: "lexicon" | undefined;
}

const FaqSchema = z.strictObject({
  id: z.enum(FAQ_IDS),
  ui: z.nullable(z.enum(UI_ELEMENT_IDS)),
  link: z.optional(z.literal("lexicon")),
});

export const FAQS: readonly Faq[] = z.array(FaqSchema).parse([
  { id: "Words", ui: null, link: "lexicon" },
  { id: "Season", ui: null },
  { id: "Offline", ui: "productionRate" },
  { id: "Off", ui: "buildSlots" },
  { id: "Boosts", ui: "buildSlots" },
  { id: "Full", ui: "upgradeButton" },
  { id: "Faster", ui: "upgradeButton" },
  { id: "Starve", ui: "troops" },
  { id: "Energy", ui: "energy" },
  { id: "Auto", ui: "autoHarvest" },
  { id: "Attacked", ui: "defense" },
  { id: "Revenge", ui: "defense" },
  { id: "Rank", ui: "leagues" },
  { id: "Next", ui: "calendar" },
  { id: "Contest", ui: "contest" },
]);

/** Le palier où une question s'ouvre : celui de l'élément dont elle parle, ou le premier. */
export function faqTier(faq: Faq): number {
  if (faq.ui === null) return 0;
  return elementTier(faq.ui);
}

/**
 * Les gestes de la page « Aide » (règle C-17) : ouverte, ouverte pendant un tuto, ouverte quand
 * la bouée portait sa pastille (ADR 0137), un tuto rejoué, une question ouverte.
 */
export const HELP_GESTURES = [
  "helpOpen",
  "helpInTuto",
  "helpOnBadge",
  "tutoReplay",
  "tutoReread",
  ...FAQ_IDS.map((id) => `faq${id}` as const),
] as const;
