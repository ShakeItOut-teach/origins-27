import { closedRanks } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { ReactNode } from "react";
import { TROOP_ROLE_KEYS } from "@o27/data";
import type { TextKey, TroopId } from "@o27/data";
import { centrosomeSheetLegend, helpItems } from "../game/centrosomeView";
import type { LegendEntry } from "../game/facts";
import type { HelpItem, Hunger } from "../game/centrosomeView";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import type { useLegend } from "../game/useLegend";
import { useReveal } from "../game/useReveal";
import { FactGlyph, FactLevel } from "./FactView";
import { FurtherNote } from "./FurtherNote";
import { GainList } from "./GainList";
import { ResourceIcon, TroopIcon } from "./icons";
import { LineIcon } from "./LineIcon";
import type { LineIconName } from "./LineIcon";
import { StatGlyph } from "./TroopFigure";

const KEYS: Readonly<Record<Exclude<HelpItem, "role">, TextKey>> = {
  nursery: "organelle.nursery.role",
  head: "centro.help.head",
  upkeep: "label.upkeepText",
  short: "centro.upkeepOutruns",
  attack: "centro.help.attack",
  defense: "centro.help.defense",
  birth: "centro.help.birth",
  cost: "centro.help.cost",
  pick: "centro.help.pick",
  old: "centro.help.old",
  closed: "centro.help.closed",
};

function phrase(item: HelpItem, picked: TroopId | null, lang: Lang): string {
  if (item === "role") {
    const role = picked === null ? null : TROOP_ROLE_KEYS[picked];
    return role === null ? "" : translate(lang, role);
  }
  return fillText(translate(lang, KEYS[item]), {
    o: translate(lang, "organelle.reticulum.name"),
  });
}

const LINES: Partial<Record<HelpItem, LineIconName>> = {
  birth: "time",
  upkeep: "upkeep",
  short: "famine",
};

type Examples = Readonly<Record<"role" | "old" | "closed", TroopId | undefined>>;

function sign(item: HelpItem, examples: Examples): ReactNode {
  const name = LINES[item];
  if (name !== undefined) return <LineIcon name={name} size={20} />;
  if (item === "head") return <StatGlyph name="owned" />;
  if (item === "attack" || item === "defense") return <StatGlyph name={item} />;
  if (item === "cost") return <ResourceIcon id="sugar" />;
  if (item === "closed")
    return (
      <span className="troop-closed-sign">
        {examples.closed !== undefined && <TroopIcon id={examples.closed} size={24} />}
        <StatGlyph name="lock" />
      </span>
    );
  const example = item === "role" || item === "old" ? examples[item] : undefined;
  if (example === undefined) return null;
  return (
    <>
      {item === "old" && <LineIcon name="cells" size={20} />}
      <TroopIcon id={example} size={24} />
    </>
  );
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
  readonly old: readonly TroopId[];
  readonly hunger: Hunger | null;
}) {
  const { state, lang, legend, picked, old, hunger } = props;
  const shown = useReveal(legend.open, "start");
  if (!legend.open) return null;
  const examples: Examples = {
    role: picked ?? undefined,
    old: old[0],
    closed: closedRanks(state)[0]?.troops[0],
  };
  return (
    <div
      ref={legend.panel}
      id={legend.id}
      role="region"
      aria-label={translate(lang, "sheet.about")}
      tabIndex={-1}
    >
      <div ref={shown} className="centro-help-top" />
      <GainList state={state} id="nursery" lang={lang} />
      <FurtherNote state={state} id="nursery" lang={lang} />
      <dl className="centro-help" data-testid="centro-help">
        {helpItems(state, { picked, hunger, old: old.length > 0 }).map((item) => (
          <div key={item} data-testid={`centro-help-${item}`}>
            <dt>{sign(item, examples)}</dt>
            <dd>{phrase(item, picked, lang)}</dd>
          </div>
        ))}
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
