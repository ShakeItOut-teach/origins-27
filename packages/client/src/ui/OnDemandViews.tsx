import type { ComponentProps } from "react";
import type { CellCanvas as CellCanvasNow } from "../cell/CellCanvas";
import type { CheatPanel as CheatPanelNow } from "./CheatPanel";
import { createPart } from "../game/lazyPart";
import type { LinkArrivalSheet as LinkArrivalNow } from "./LinkArrivalSheet";
import type { MapView as MapViewNow } from "./MapView";
import { OnDemand } from "./OnDemand";
import type { ResearchView as ResearchViewNow } from "./ResearchView";
import type { RivalsView as RivalsViewNow } from "./RivalsView";
import type { SanctionSheet as SanctionSheetNow } from "./SanctionSheet";
import type { StatsPanel as StatsPanelNow } from "./StatsPanel";
import { StillPlate } from "./StillPlate";

/**
 * Les écrans qui ne servent pas au premier écran se chargent à la demande (règle F-15) : le
 * premier chargement reste léger. Chacun garde le nom et les propriétés de l'écran qu'il porte.
 */

const cellCanvas = createPart(() =>
  import("../cell/CellCanvas").then((module) => module.CellCanvas),
);
const cheatPanel = createPart(() => import("./CheatPanel").then((module) => module.CheatPanel));
const linkArrival = createPart(() =>
  import("./LinkArrivalSheet").then((module) => module.LinkArrivalSheet),
);
const mapView = createPart(() => import("./MapView").then((module) => module.MapView));
const researchView = createPart(() =>
  import("./ResearchView").then((module) => module.ResearchView),
);
const rivalsView = createPart(() => import("./RivalsView").then((module) => module.RivalsView));
const sanctionSheet = createPart(() =>
  import("./SanctionSheet").then((module) => module.SanctionSheet),
);
const statsPanel = createPart(() => import("./StatsPanel").then((module) => module.StatsPanel));

/**
 * La planche vivante de la cellule : PixiJS est lourd. Pendant qu'il arrive, le champ du
 * microscope reste vide et se touche déjà : un toucher récolte.
 */
export function CellCanvas(props: ComponentProps<typeof CellCanvasNow>) {
  return (
    <OnDemand
      part={cellCanvas}
      props={props}
      still={(gap) => (
        <StillPlate
          gap={gap}
          lang={props.lang}
          {...(props.onTap === undefined
            ? {}
            : { tap: { label: props.label, onTap: props.onTap } })}
        />
      )}
    />
  );
}

/** L'onglet « Triche », ouvert depuis « Ma partie » par un gardien. */
export function CheatPanel(props: ComponentProps<typeof CheatPanelNow>) {
  return <OnDemand part={cheatPanel} props={props} />;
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

/**
 * L'onglet Évoluer : on n'y passe qu'en choisissant d'évoluer, jamais au premier écran. Il se
 * charge donc à la demande, avec ses explications repliées et leurs styles.
 */
export function ResearchView(props: ComponentProps<typeof ResearchViewNow>) {
  return <OnDemand part={researchView} props={props} />;
}

/** Les rivaux : ils n'existent qu'à partir de leur palier. */
export function RivalsView(props: ComponentProps<typeof RivalsViewNow>) {
  return <OnDemand part={rivalsView} props={props} />;
}

/** Les statistiques du jeu, ouvertes depuis « Ma partie ». */
export function StatsPanel(props: ComponentProps<typeof StatsPanelNow>) {
  return <OnDemand part={statsPanel} props={props} />;
}

/** La fenêtre d'une sanction : elle ne sert qu'au joueur sanctionné (R-142d2). */
export function SanctionSheet(props: ComponentProps<typeof SanctionSheetNow>) {
  return <OnDemand part={sanctionSheet} props={props} sheet />;
}
