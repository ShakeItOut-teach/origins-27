import type { PlayerState } from "@o27/core";
import type { ReactNode } from "react";
import { BALANCE, TROOP_ROLE_KEYS } from "@o27/data";
import type { TroopId } from "@o27/data";
import { centrosomeSheetLegend, helpItems, hungerNow } from "../game/centrosomeView";
import type { LegendEntry } from "../game/facts";
import type { HelpItem } from "../game/centrosomeView";
import { centrosomeText } from "../game/centrosomeText";
import type { PageTextKey } from "../game/centrosomeText";
import { fillText } from "../game/text";
import type { Lang } from "../game/text";
import type { useLegend } from "../game/useLegend";
import { useReveal } from "../game/useReveal";
import { FactGlyph, FactLevel } from "./FactView";
import { FurtherNote } from "./FurtherNote";
import { GainList } from "./GainList";
import { ResourceIcon, TroopIcon } from "./icons";
import { LineIcon } from "./LineIcon";
import type { LineIconName } from "./LineIcon";
import { RankTag } from "./RankTag";
import { StatGlyph } from "./TroopFigure";
import { TroopSummary } from "./TroopSummary";

const KEYS: Readonly<Record<Exclude<HelpItem, "role">, PageTextKey>> = {
  nursery: "organelle.nursery.role",
  head: "centro.help.head",
  upkeep: "label.upkeepText",
  short: "centro.upkeepOutruns",
  attack: "centro.help.attack",
  defense: "centro.help.defense",
  birth: "centro.help.birth",
  cost: "centro.help.cost",
  pick: "centro.help.pick",
  levels: "centro.help.levels",
  closed: "centro.help.closed",
};

function phrase(item: HelpItem, picked: TroopId | null, lang: Lang): string {
  if (item === "role") {
    const role = picked === null ? null : TROOP_ROLE_KEYS[picked];
    return role === null ? "" : centrosomeText(lang, role);
  }
  return fillText(centrosomeText(lang, KEYS[item]), {
    o: centrosomeText(lang, "organelle.reticulum.name"),
    p: 100 - BALANCE.training.maxSpendPercent,
  });
}

const LINES: Partial<Record<HelpItem, LineIconName>> = {
  birth: "time",
  upkeep: "upkeep",
  short: "famine",
  closed: "lock",
};

function sign(item: HelpItem, drawn: TroopId): ReactNode {
  const name = LINES[item];
  if (name !== undefined) return <LineIcon name={name} size={20} />;
  if (item === "head") return <StatGlyph name="owned" />;
  if (item === "attack" || item === "defense") return <StatGlyph name={item} />;
  if (item === "cost") return <ResourceIcon id="sugar" />;
  if (item === "levels") return <RankTag rank={1} />;
  return <TroopIcon id={drawn} size={24} />;
}

function SheetSign({ entry }: { readonly entry: LegendEntry }) {
  if (entry.mark !== undefined) return <span className="legend-mark">{entry.mark}</span>;
  if (entry.icon === null) return <FactLevel level={1} />;
  return <FactGlyph icon={entry.icon} />;
}

export function CentrosomeHelp(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly legend: ReturnType<typeof useLegend>;
  readonly picked: TroopId | null;
  readonly drawn: TroopId;
  readonly levels: boolean;
  readonly short: boolean;
}) {
  const { state, lang, legend, picked, levels, short } = props;
  const hunger = hungerNow(state, lang);
  const shown = useReveal(legend.open, "start");
  if (!legend.open) return null;
  return (
    <div
      ref={legend.panel}
      id={legend.id}
      role="region"
      aria-label={centrosomeText(lang, "sheet.about")}
      tabIndex={-1}
    >
      <div ref={shown} className="centro-help-top" />
      <TroopSummary {...{ state, lang, hunger }} />
      <GainList state={state} id="nursery" lang={lang} />
      <FurtherNote state={state} id="nursery" lang={lang} />
      <dl className="centro-help" data-testid="centro-help">
        {helpItems(state, { picked, levels, short: short || hunger?.short === true }).map(
          (item) => (
            <div key={item} data-testid={`centro-help-${item}`}>
              <dt>{sign(item, props.drawn)}</dt>
              <dd>{phrase(item, picked, lang)}</dd>
            </div>
          ),
        )}
        {centrosomeSheetLegend(state, picked, lang).map((entry) => (
          <div key={entry.id} data-testid={`centro-help-sheet-${entry.id}`}>
            <dt>
              <SheetSign entry={entry} />
            </dt>
            <dd>{entry.text}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
