import type { ComponentProps } from "react";
import { createPart } from "../game/lazyPart";
import { OnDemand } from "./OnDemand";
import type { ScreenLegend as ScreenLegendNow } from "./ScreenLegend";

/**
 * Le « ? » d'un écran du premier chargement (l'en-tête, ses repères), chargé à la demande
 * (F-15) : sa légende dessine les gravures, que le premier écran n'a pas à porter.
 */
const screenLegend = createPart(() =>
  import("./ScreenLegend").then((module) => module.ScreenLegend),
);

const nothing = (): null => null;

export function LazyLegend(props: ComponentProps<typeof ScreenLegendNow>) {
  return <OnDemand part={screenLegend} props={props} still={nothing} />;
}
