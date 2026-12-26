import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { ReactNode } from "react";
import { centrosomeText } from "../game/centrosomeText";
import type { PageTextKey } from "../game/centrosomeText";
import { spliceHelpItems, spliceSheetLegend } from "../game/splice";
import type { Splice, SpliceHelpItem, SpliceView } from "../game/splice";
import { fillText } from "../game/text";
import type { Lang } from "../game/text";
import type { useLegend } from "../game/useLegend";
import { FurtherNote } from "./FurtherNote";
import { GainList } from "./GainList";
import { HelpPage } from "./HelpPage";
import { ResourceIcon, TroopIcon } from "./icons";
import { LineIcon } from "./LineIcon";
import type { LineIconName } from "./LineIcon";
import { OrganelleGlyph } from "./OrganelleGlyph";
import { RankTag } from "./RankTag";
import { StatGlyph } from "./TroopFigure";

const KEYS: Readonly<Record<SpliceHelpItem, PageTextKey>> = {
  role: "organelle.spliceosome.role",
  attack: "centro.help.attack",
  defense: "centro.help.defense",
  then: "splice.help.then",
  levels: "splice.help.levels",
  pick: "splice.help.pick",
  top: "splice.help.top",
  cost: "splice.help.cost",
  time: "splice.help.time",
  upkeep: "label.upkeepText",
  short: "centro.upkeepOutruns",
  locked: "splice.help.locked",
};

const LINES: Partial<Record<SpliceHelpItem, LineIconName>> = {
  then: "then",
  time: "time",
  upkeep: "upkeep",
  short: "famine",
};

function sign(item: SpliceHelpItem, splice: Splice): ReactNode {
  const name = LINES[item];
  if (name !== undefined) return <LineIcon name={name} size={20} />;
  if (item === "attack" || item === "defense") return <StatGlyph name={item} />;
  if (item === "cost") return <ResourceIcon id="sugar" />;
  if (item === "levels") return <RankTag rank={1} />;
  if (item === "pick" || item === "top")
    return <TroopIcon id={item === "pick" ? splice.troop : splice.into} size={24} />;
  return <OrganelleGlyph id="spliceosome" />;
}

export function SpliceHelp(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly legend: ReturnType<typeof useLegend>;
  readonly splice: Splice;
  readonly view: SpliceView;
}) {
  const { state, lang, legend, splice, view } = props;
  const holes = {
    p: 100 - BALANCE.splicing.maxSpendPercent,
    top: centrosomeText(lang, "splice.top"),
  };
  const rows = spliceHelpItems(state, view.hunger).map((id) => ({
    ...{ id, sign: sign(id, splice) },
    text: fillText(centrosomeText(lang, KEYS[id]), holes),
  }));
  return (
    <HelpPage {...{ lang, legend, rows }} sheet={spliceSheetLegend(state, view.cost, lang)}>
      <GainList {...{ state, lang }} id="spliceosome" />
      <FurtherNote {...{ state, lang }} id="spliceosome" />
    </HelpPage>
  );
}
