/**
 * Les questions fréquentes de la page « Aide » (ADR 0068, conception des tutos, section 5). Une
 * question s'ouvre à son palier, comme le reste du jeu. Leurs textes sont `faq.<id>.q` et
 * `faq.<id>.a` ; un chiffre y entre par un trou de `TUTORIAL_VALUES`.
 */
import { z } from "zod";

export const FAQ_IDS = [
  "Offline",
  "Words",
  "Season",
  "Full",
  "Off",
  "Faster",
  "Energy",
  "Starve",
  "Steal",
  "Next",
] as const;
export type FaqId = (typeof FAQ_IDS)[number];

export interface Faq {
  readonly id: FaqId;
  /** Le palier où la question s'ouvre. */
  readonly tier: number;
  /** Un lien vers une page du jeu, sous la réponse. */
  readonly link?: "lexicon" | undefined;
}

const FaqSchema = z.strictObject({
  id: z.enum(FAQ_IDS),
  tier: z.number().int().min(0),
  link: z.literal("lexicon").optional(),
});

export const FAQS: readonly Faq[] = z.array(FaqSchema).parse([
  { id: "Offline", tier: 0 },
  { id: "Words", tier: 0, link: "lexicon" },
  { id: "Season", tier: 0 },
  { id: "Full", tier: 1 },
  { id: "Off", tier: 1 },
  { id: "Faster", tier: 2 },
  { id: "Energy", tier: 3 },
  { id: "Starve", tier: 4 },
  { id: "Steal", tier: 5 },
  { id: "Next", tier: 6 },
]);

/**
 * Les gestes de la page « Aide » (règle C-17) : ouverte, ouverte pendant un tuto, un tuto
 * rejoué, une question ouverte.
 */
export const HELP_GESTURES = [
  "helpOpen",
  "helpInTuto",
  "tutoReplay",
  ...FAQ_IDS.map((id) => `faq${id}` as const),
] as const;
