import type { ComponentProps } from "react";
import { createPart } from "../game/lazyPart";
import { OnDemand } from "./OnDemand";
import type { StoryReader as StoryReaderNow } from "./StoryReader";

/**
 * Le récit d'un combat, ouvert de sa carte, des Récits ou du bilan du retour (ADR 0144), chargé à
 * la demande (F-15). À part de `OnDemandViews` : les Récits, eux-mêmes chargés de là, l'ouvrent
 * sans former de boucle entre les deux fichiers.
 */
const storyReader = createPart(() => import("./StoryReader").then((module) => module.StoryReader));

export function StoryReader(props: ComponentProps<typeof StoryReaderNow>) {
  return <OnDemand part={storyReader} props={props} sheet />;
}
