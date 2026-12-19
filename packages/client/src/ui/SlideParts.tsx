import type { ComponentProps } from "react";
import { createPart } from "../game/lazyPart";
import { OnDemand } from "./OnDemand";
import type { SlideLayer as SlideLayerNow } from "./SlideLayer";

/**
 * Ce qui fait la lame, au-delà de son cadre, se charge à la demande (règle F-15, ADR 0134) : les
 * organites et leurs gravures. Une partie neuve n'en a pas besoin au premier écran. Pendant
 * l'attente, la lame reste là, vide autour de la cellule.
 */

const slideLayer = createPart(() => import("./SlideLayer").then((module) => module.SlideLayer));

const nothing = (): null => null;

/** Les organites posés sur la lame. */
export function SlideLayer(props: ComponentProps<typeof SlideLayerNow>) {
  return <OnDemand part={slideLayer} props={props} still={nothing} />;
}
