/**
 * Le guide des nouveautés, côté écran : quelles fiches sont ouvertes à ce palier, et leurs
 * textes avec les noms du vocabulaire qu'il a choisi.
 */
import { GUIDE_STEPS, GUIDE_STEP_TIERS, UNLOCKS } from "@o27/data";
import type { GuideStep, TextKey } from "@o27/data";

/** Le palier où une fiche apparaît : celui du premier élément qu'elle explique. */
export function guideTier(step: GuideStep): number {
  const fixed = GUIDE_STEP_TIERS[step.id];
  if (fixed !== undefined) return fixed;
  const tiers = step.ui.map(
    (element) =>
      UNLOCKS.find((unlock) => unlock.ui.includes(element))?.tier ?? Number.POSITIVE_INFINITY,
  );
  return Math.min(...tiers);
}

/** Les fiches ouvertes à ce palier, dans l'ordre où elles sont apparues. */
export function guideSteps(tier: number): GuideStep[] {
  return GUIDE_STEPS.map((step, index) => ({ step, index, at: guideTier(step) }))
    .filter((entry) => entry.at <= tier)
    .sort((a, b) => a.at - b.at || a.index - b.index)
    .map((entry) => entry.step);
}

/** Le texte d'une fiche, où `{o:…}` et `{r:…}` prennent le nom d'un organite ou d'une ressource. */
export function guideText(text: string, t: (key: TextKey) => string): string {
  return text
    .replace(/\{o:(\w+)\}/g, (_, id: string) => t(`organelle.${id}.name` as TextKey))
    .replace(/\{r:(\w+)\}/g, (_, id: string) => t(`resource.${id}` as TextKey));
}
