import type { ComponentProps } from "react";
import { createPart } from "../game/lazyPart";
import type { CellViewSwitch as CellViewSwitchNow } from "./CellViewSwitch";
import type { NextStep as NextStepNow } from "./NextStep";
import { OnDemand } from "./OnDemand";
import type { SlideLayer as SlideLayerNow } from "./SlideLayer";
import type { SlideTable as SlideTableNow } from "./SlideTable";
import type { SlideTools as SlideToolsNow } from "./SlideTools";

/**
 * Ce qui fait la lame, au-delà de son cadre, se charge à la demande (règle F-15, ADR 0134) : les
 * organites et leurs gravures, les outils du mode Arranger, la bascule, le tableau, le prochain
 * pas. Une partie neuve n'en a pas besoin au premier écran. Pendant l'attente, la lame reste là,
 * vide autour de la cellule.
 */

const slideLayer = createPart(() => import("./SlideLayer").then((module) => module.SlideLayer));
const slideTools = createPart(() => import("./SlideTools").then((module) => module.SlideTools));
const slideTable = createPart(() => import("./SlideTable").then((module) => module.SlideTable));

const cellViewSwitch = createPart(() =>
  import("./CellViewSwitch").then((module) => module.CellViewSwitch),
);
const nextStep = createPart(() => import("./NextStep").then((module) => module.NextStep));

const nothing = (): null => null;

/** Les organites posés sur la lame. */
export function SlideLayer(props: ComponentProps<typeof SlideLayerNow>) {
  return <OnDemand part={slideLayer} props={props} still={nothing} />;
}

/** Les outils du mode Arranger. */
export function SlideTools(props: ComponentProps<typeof SlideToolsNow>) {
  return <OnDemand part={slideTools} props={props} />;
}

/** La bascule Lame ⇄ Tableau. */
export function CellViewSwitch(props: ComponentProps<typeof CellViewSwitchNow>) {
  return <OnDemand part={cellViewSwitch} props={props} still={nothing} />;
}

/** Le prochain pas, sous la lame. */
export function NextStep(props: ComponentProps<typeof NextStepNow>) {
  return <OnDemand part={nextStep} props={props} still={nothing} />;
}

/** Le tableau de la Cellule. */
export function SlideTable(props: ComponentProps<typeof SlideTableNow>) {
  return <OnDemand part={slideTable} props={props} />;
}
