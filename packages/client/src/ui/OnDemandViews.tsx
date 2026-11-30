import type { ComponentProps } from "react";
import { createPart } from "../game/lazyPart";
import type { MapView as MapViewNow } from "./MapView";
import { OnDemand } from "./OnDemand";
import type { RivalsView as RivalsViewNow } from "./RivalsView";
import type { StatsPanel as StatsPanelNow } from "./StatsPanel";

/**
 * Les écrans qui ne servent pas au premier écran se chargent à la demande (règle F-15) : le
 * premier chargement reste léger. Chacun garde le nom et les propriétés de l'écran qu'il porte.
 */

const mapView = createPart(() => import("./MapView").then((module) => module.MapView));
const rivalsView = createPart(() => import("./RivalsView").then((module) => module.RivalsView));
const statsPanel = createPart(() => import("./StatsPanel").then((module) => module.StatsPanel));

/** La goutte et l'océan : ils n'existent qu'à partir de leur palier. */
export function MapView(props: ComponentProps<typeof MapViewNow>) {
  return <OnDemand part={mapView} props={props} />;
}

/** Les rivaux : ils n'existent qu'à partir de leur palier. */
export function RivalsView(props: ComponentProps<typeof RivalsViewNow>) {
  return <OnDemand part={rivalsView} props={props} />;
}

/** Les statistiques du jeu, ouvertes depuis « Ma partie ». */
export function StatsPanel(props: ComponentProps<typeof StatsPanelNow>) {
  return <OnDemand part={statsPanel} props={props} />;
}
