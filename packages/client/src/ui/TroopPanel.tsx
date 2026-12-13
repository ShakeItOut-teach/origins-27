import type { ComponentProps } from "react";
import { createPart } from "../game/lazyPart";
import type { CentrosomePanel } from "./CentrosomePanel";
import { OnDemand } from "./OnDemand";

const centrosome = createPart(() =>
  import("./CentrosomePanel").then((module) => module.CentrosomePanel),
);

/**
 * Le Centrosome n'existe qu'à partir de son palier : sa fiche se charge à la demande (règle
 * F-15), le premier chargement reste léger. Pendant l'attente, elle le dit ; si elle ne vient
 * pas, elle propose de réessayer.
 */
export function TroopPanel(props: ComponentProps<typeof CentrosomePanel>) {
  return <OnDemand part={centrosome} props={props} />;
}
