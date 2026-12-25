import type { ComponentProps, ReactNode } from "react";
import type { BuildQueue as BuildQueueNow } from "./BuildQueue";
import type { CellLegend as CellLegendNow } from "./CellLegend";
import { createPart, failedAction } from "../game/lazyPart";
import type { PartGap } from "../game/lazyPart";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import type { NextStep as NextStepNow } from "./NextStep";
import type { NucleusMenu as NucleusMenuNow } from "./NucleusMenu";
import { OnDemand } from "./OnDemand";
import type { SheetHelp as SheetHelpNow, SheetLegend as SheetLegendNow } from "./SheetLegend";
import { SheetRefusal } from "./SheetRefusal";
import type { SheetWorks as SheetWorksNow } from "./SheetWorks";
import type { SlideLayer as SlideLayerNow } from "./SlideLayer";
import type { SlideTable as SlideTableNow } from "./SlideTable";
import type { SlideTools as SlideToolsNow } from "./SlideTools";

const slideLayer = createPart(() => import("./SlideLayer").then((module) => module.SlideLayer));
const slideTools = createPart(() => import("./SlideTools").then((module) => module.SlideTools));
const slideTable = createPart(() => import("./SlideTable").then((module) => module.SlideTable));

const nucleusMenu = createPart(() => import("./NucleusMenu").then((module) => module.NucleusMenu));
const buildQueue = createPart(() => import("./BuildQueue").then((module) => module.BuildQueue));
const nextStep = createPart(() => import("./NextStep").then((module) => module.NextStep));
const cellLegend = createPart(() => import("./CellLegend").then((module) => module.CellLegend));

const sheetHelp = createPart(() => import("./SheetLegend").then((module) => module.SheetHelp));

const sheetLegend = createPart(() => import("./SheetLegend").then((module) => module.SheetLegend));

const sheetWorks = createPart(() => import("./SheetWorks").then((module) => module.SheetWorks));

const nothing = (): null => null;

function noOrganelles(gap: PartGap, lang: Lang): ReactNode {
  if (gap.kind !== "missing") return null;
  const again = failedAction(gap.tries) === "retry";
  return (
    <div className="slide-gap" role="alert" data-testid="slide-gap">
      <p>{translate(lang, "part.failed.title")}</p>
      <button
        type="button"
        className="button button-small"
        onClick={() => {
          if (again) gap.retry();
          else window.location.reload();
        }}
      >
        {translate(lang, again ? "action.retry" : "action.reload")}
      </button>
    </div>
  );
}

/** Les organites posés sur la lame. */
export function SlideLayer(props: ComponentProps<typeof SlideLayerNow>) {
  return (
    <OnDemand part={slideLayer} props={props} still={(gap) => noOrganelles(gap, props.lang)} />
  );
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

export function SheetHelp(props: ComponentProps<typeof SheetHelpNow>) {
  return <OnDemand part={sheetHelp} props={props} still={nothing} />;
}

export function SheetLegend(props: ComponentProps<typeof SheetLegendNow>) {
  return <OnDemand part={sheetLegend} props={props} still={nothing} />;
}

export function SheetWorks(
  props: ComponentProps<typeof SheetWorksNow> & ComponentProps<typeof SheetRefusal>,
) {
  const { canUpgrade, onGo, ...works } = props;
  const { state, id, lang } = works;
  return (
    <>
      <OnDemand part={sheetWorks} props={works} still={nothing} />
      <SheetRefusal {...{ state, id, lang, canUpgrade, onGo }} />
    </>
  );
}
