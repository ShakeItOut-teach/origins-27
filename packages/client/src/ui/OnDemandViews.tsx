import type { ComponentProps } from "react";
import type { CellCanvas as CellCanvasNow } from "../cell/CellCanvas";
import { createPart } from "../game/lazyPart";
import { translate } from "../game/text";
import type { LinkArrivalSheet as LinkArrivalNow } from "./LinkArrivalSheet";
import type { MapView as MapViewNow } from "./MapView";
import { OnDemand } from "./OnDemand";
import type { RivalsView as RivalsViewNow } from "./RivalsView";
import type { StatsPanel as StatsPanelNow } from "./StatsPanel";
import { StillPlate } from "./StillPlate";

/**
 * Les écrans qui ne servent pas au premier écran se chargent à la demande (règle F-15) : le
 * premier chargement reste léger. Chacun garde le nom et les propriétés de l'écran qu'il porte.
 */

const cellCanvas = createPart(() =>
  import("../cell/CellCanvas").then((module) => module.CellCanvas),
);
const linkArrival = createPart(() =>
  import("./LinkArrivalSheet").then((module) => module.LinkArrivalSheet),
);
const mapView = createPart(() => import("./MapView").then((module) => module.MapView));
const rivalsView = createPart(() => import("./RivalsView").then((module) => module.RivalsView));
const statsPanel = createPart(() => import("./StatsPanel").then((module) => module.StatsPanel));

/**
 * La planche vivante de la cellule : PixiJS est lourd. La planche fixe tient sa place pendant
 * qu'il arrive, et le jeu reste jouable : un toucher récolte.
 */
export function CellCanvas(props: ComponentProps<typeof CellCanvasNow>) {
  return (
    <OnDemand
      part={cellCanvas}
      props={props}
      still={(why) => (
        <StillPlate
          tap={{ label: props.label, onTap: props.onTap }}
          {...(why === "failed" ? { caption: translate(props.lang, "plate.still.cell") } : {})}
          {...(why === "crashed"
            ? {
                caption: translate(props.lang, "crash.title"),
                reload: translate(props.lang, "action.reload"),
              }
            : {})}
        />
      )}
    />
  );
}

/**
 * La fiche du retour d'un lien : elle ne sert qu'au retour d'un lien. Si elle ne vient pas, une
 * fiche le dit et propose de réessayer.
 */
export function LinkArrivalSheet(props: ComponentProps<typeof LinkArrivalNow>) {
  return <OnDemand part={linkArrival} props={props} sheet />;
}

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
