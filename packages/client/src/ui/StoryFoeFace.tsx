import type { StoryFoe } from "../game/story";
import { PreyIcon } from "./icons";
import { RivalVignette } from "./RivalVignette";

/**
 * Le visage de l'autre camp dans un récit (ADR 0144) : le rival tel que sur la carte, ou le
 * pictogramme de la proie. Purement décoratif : son nom est écrit à côté.
 */
export function StoryFoeFace({ foe }: { readonly foe: StoryFoe }) {
  if (foe.prey !== null) return <PreyIcon kind={foe.prey} />;
  return <RivalVignette hue={foe.hue} seed={foe.seed} />;
}
