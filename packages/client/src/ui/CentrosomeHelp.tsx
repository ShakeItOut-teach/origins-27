import { closedRanks } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { ReactNode } from "react";
import { TROOP_ROLE_KEYS } from "@o27/data";
import type { TextKey, TroopId } from "@o27/data";
import { centrosomeSheetLegend, helpItems } from "../game/centrosomeView";
import type { LegendEntry } from "../game/facts";
import type { HelpItem } from "../game/centrosomeView";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import type { useLegend } from "../game/useLegend";
import { FactGlyph, FactLevel } from "./FactView";
import { ResourceIcon, TroopIcon } from "./icons";
import { LineIcon } from "./LineIcon";
import { StatGlyph } from "./TroopFigure";

const KEYS: Readonly<Record<Exclude<HelpItem, "role">, TextKey>> = {
  head: "centro.help.head",
  upkeep: "label.upkeepText",
  owned: "centro.help.owned",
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

type Examples = Readonly<Record<"role" | "old" | "closed", TroopId | undefined>>;

function sign(item: HelpItem, examples: Examples): ReactNode {
  switch (item) {
    case "role":
    case "old": {
      const example = examples[item];
      return example === undefined ? null : <TroopIcon id={example} size={24} />;
    }
    case "owned":
    case "attack":
    case "defense":
    case "birth":
      return <StatGlyph name={item} />;
    case "cost":
      return <ResourceIcon id="sugar" />;
    case "upkeep":
      return (
        <>
          <LineIcon name="upkeep" size={20} />
          <ResourceIcon id="sugar" />
        </>
      );
    case "closed":
      return (
        <span className="troop-closed-sign">
          {examples.closed !== undefined && <TroopIcon id={examples.closed} size={24} />}
          <StatGlyph name="lock" />
        </span>
      );
    case "head":
    case "pick":
      return null;
  }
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
}) {
  const { state, lang, legend, picked, old } = props;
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
      aria-label={translate(lang, "legend.title")}
      tabIndex={-1}
    >
      <dl className="centro-help" data-testid="centro-help">
        {helpItems(state, picked, old.length > 0).map((item) => (
          <div key={item} data-testid={`centro-help-${item}`}>
            <dt>{sign(item, examples)}</dt>
            <dd>{phrase(item, picked, lang)}</dd>
          </div>
        ))}
        {centrosomeSheetLegend(state, lang).map((entry) => (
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
