/**
 * Les vrais termes de la biologie. Ils remplacent les mots simples quand le joueur le veut
 * (c'est le réglage par défaut). Seuls les textes qui changent sont ici.
 */
import type { TextKey } from "./fr";
import type { frScience } from "./science-fr";

export type { ScienceTexts } from "./science-fr";
export { frScience } from "./science-fr";
export { enScience } from "./science-en";

/** Les mots expliqués dans le lexique : la clé du mot, et celle de son explication. */
export const LEXICON = [
  ["resource.sugar", "lexicon.sugar"],
  ["resource.bricks", "lexicon.bricks"],
  ["organelle.mitochondrion.name", "lexicon.mitochondrion"],
  ["organelle.vacuole.name", "lexicon.vacuole"],
  ["organelle.ribosome.name", "lexicon.ribosome"],
  ["organelle.nursery.name", "lexicon.nursery"],
  ["organelle.golgi.name", "lexicon.golgi"],
  ["organelle.lysosome.name", "lexicon.lysosome"],
  ["organelle.reticulum.name", "lexicon.reticulum"],
  ["troop.hunter.name", "lexicon.hunter"],
  ["troop.armored.name", "lexicon.armored"],
  ["troop.swift.name", "lexicon.swift"],
  ["troop.toxic.name", "lexicon.toxic"],
  ["troop.guardian.name", "lexicon.guardian"],
  ["troop.scout.name", "lexicon.scout"],
  ["troop.carrier.name", "lexicon.carrier"],
  ["prey.soft.name", "lexicon.soft"],
  ["prey.aggressive.name", "lexicon.aggressive"],
  ["prey.fleeing.name", "lexicon.fleeing"],
] as const satisfies readonly (readonly [keyof typeof frScience, TextKey])[];
