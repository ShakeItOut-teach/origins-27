import type { ComponentProps } from "react";
import type { BuildQueue as BuildQueueNow } from "./BuildQueue";
import type { CellLegend as CellLegendNow } from "./CellLegend";
import { createPart } from "../game/lazyPart";
import type { NextStep as NextStepNow } from "./NextStep";
import type { NucleusMenu as NucleusMenuNow } from "./NucleusMenu";
import { OnDemand } from "./OnDemand";
import type { SheetLegend as SheetLegendNow } from "./SheetLegend";
import type { BuildingNote as BuildingNoteNow } from "./BuildingNote";
import type { SheetQueued as SheetQueuedNow } from "./SheetQueued";
import type { SlideLayer as SlideLayerNow } from "./SlideLayer";
import type { SlideTable as SlideTableNow } from "./SlideTable";
import type { SlideTools as SlideToolsNow } from "./SlideTools";

/**
 * Ce qui fait la lame, au-delà de son cadre, se charge à la demande (règle F-15, ADR 0134) : les
 * organites et leurs gravures, les réglages de la lame, le menu du noyau, le tableau, le prochain
 * pas, la file des chantiers (ADR 0134, 0150), le « ? » de sa légende (G-60) ; et, pour la fiche
 * d'un organite, son « ? », son chantier et sa file. Une partie neuve n'en a pas besoin au premier
 * écran. Pendant l'attente, la lame reste là, vide autour de la cellule.
 */

const slideLayer = createPart(() => import("./SlideLayer").then((module) => module.SlideLayer));
const slideTools = createPart(() => import("./SlideTools").then((module) => module.SlideTools));
const slideTable = createPart(() => import("./SlideTable").then((module) => module.SlideTable));

const nucleusMenu = createPart(() => import("./NucleusMenu").then((module) => module.NucleusMenu));
const buildQueue = createPart(() => import("./BuildQueue").then((module) => module.BuildQueue));
const nextStep = createPart(() => import("./NextStep").then((module) => module.NextStep));
const cellLegend = createPart(() => import("./CellLegend").then((module) => module.CellLegend));

const sheetLegend = createPart(() => import("./SheetLegend").then((module) => module.SheetLegend));

const buildingNote = createPart(() =>
  import("./BuildingNote").then((module) => module.BuildingNote),
);
const sheetQueued = createPart(() => import("./SheetQueued").then((module) => module.SheetQueued));

const nothing = (): null => null;

/** Les organites posés sur la lame. */
export function SlideLayer(props: ComponentProps<typeof SlideLayerNow>) {
  return <OnDemand part={slideLayer} props={props} still={nothing} />;
}

/**
 * Les réglages de la lame, une fiche : ni attente dans la page, et une panne en fiche (ADR 0152).
 * La fermeture de la panne (Échap, un toucher sur le voile) ferme aussi le réglage : rien ne
 * revient seul au retour du réseau.
 */
export function SlideTools(props: ComponentProps<typeof SlideToolsNow>) {
  return (
    <OnDemand
      part={slideTools}
      props={props}
      sheet
      onDismiss={props.onClose}
      returnFocus={props.returnFocus}
    />
  );
}

/** Le menu du noyau. */
export function NucleusMenu(props: ComponentProps<typeof NucleusMenuNow>) {
  return <OnDemand part={nucleusMenu} props={props} still={nothing} />;
}

/** Le prochain pas, sous la lame. */
export function NextStep(props: ComponentProps<typeof NextStepNow>) {
  return <OnDemand part={nextStep} props={props} still={nothing} />;
}

/** Le tableau de la Cellule. */
export function SlideTable(props: ComponentProps<typeof SlideTableNow>) {
  return <OnDemand part={slideTable} props={props} />;
}

/** La file des chantiers, sous le prochain pas. */
export function BuildQueue(props: ComponentProps<typeof BuildQueueNow>) {
  return <OnDemand part={buildQueue} props={props} still={nothing} />;
}

/** Le « ? » de la Cellule et sa légende (G-60). */
export function CellLegend(props: ComponentProps<typeof CellLegendNow>) {
  return <OnDemand part={cellLegend} props={props} still={nothing} />;
}

/** Le « ? » de la fiche d’un organite et sa légende (G-60). */
export function SheetLegend(props: ComponentProps<typeof SheetLegendNow>) {
  return <OnDemand part={sheetLegend} props={props} still={nothing} />;
}

/** Dans la fiche d'un organite, son chantier en cours, en icônes (G-60). */
export function BuildingNote(props: ComponentProps<typeof BuildingNoteNow>) {
  return <OnDemand part={buildingNote} props={props} still={nothing} />;
}

/** Dans la fiche d'un organite, ses niveaux qui attendent dans la file (G-60). */
export function SheetQueued(props: ComponentProps<typeof SheetQueuedNow>) {
  return <OnDemand part={sheetQueued} props={props} still={nothing} />;
}
