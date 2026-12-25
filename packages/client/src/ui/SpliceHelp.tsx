import { lockedSize } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { ReactNode } from "react";
import { showsDefense } from "../game/centrosomeView";
import { centrosomeText } from "../game/centrosomeText";
import type { PageTextKey } from "../game/centrosomeText";
import { sheetLegend } from "../game/sheetLegend";
import { reachesFar } from "../game/splice";
import type { Splice } from "../game/splice";
import { fillText } from "../game/text";
import type { Lang } from "../game/text";
import type { useLegend } from "../game/useLegend";
import { EntrySign } from "./EntrySign";
import { FurtherNote } from "./FurtherNote";
import { GainList } from "./GainList";
import { HelpPage } from "./HelpPage";
import type { HelpRow } from "./HelpPage";
import { ResourceIcon, TroopIcon } from "./icons";
import { LineIcon } from "./LineIcon";
import { OrganelleGlyph } from "./OrganelleGlyph";
import { RankTag } from "./RankTag";
import { StatGlyph } from "./TroopFigure";

const SHARED = ["sugar", "time"];

type Row = readonly [id: string, sign: ReactNode, key: PageTextKey, shown: boolean];

function ownRows(state: PlayerState, splice: Splice, lang: Lang): HelpRow[] {
  const top = centrosomeText(lang, "splice.top");
  const p = 100 - BALANCE.splicing.maxSpendPercent;
  const place = <OrganelleGlyph id="spliceosome" />;
  const from = <TroopIcon id={splice.troop} size={24} />;
  const into = <TroopIcon id={splice.into} size={24} />;
  const clock = <LineIcon name="time" size={20} />;
  const meal = <LineIcon name="upkeep" size={20} />;
  const rows: readonly Row[] = [
    ["role", place, "organelle.spliceosome.role", true],
    ["attack", <StatGlyph key="attack" name="attack" />, "centro.help.attack", true],
    [
      "defense",
      <StatGlyph key="defense" name="defense" />,
      "centro.help.defense",
      showsDefense(state),
    ],
    ["levels", <RankTag key="levels" rank={1} />, "splice.help.levels", true],
    ["pick", from, "splice.help.pick", true],
    ["top", into, "splice.help.top", reachesFar(state)],
    ["cost", <ResourceIcon key="cost" id="sugar" />, "splice.help.cost", true],
    ["time", clock, "splice.help.time", true],
    ["upkeep", meal, "label.upkeepText", true],
    ["locked", place, "splice.help.locked", lockedSize(state) > 0],
  ];
  return rows.flatMap(([id, sign, key, shown]) =>
    shown ? [{ id, sign, text: fillText(centrosomeText(lang, key), { p, top }) }] : [],
  );
}

export function SpliceHelp(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly legend: ReturnType<typeof useLegend>;
  readonly splice: Splice;
}) {
  const { state, lang, legend, splice } = props;
  const sheet = sheetLegend(state, "spliceosome", lang)
    .filter(({ id }) => !SHARED.includes(id))
    .map((entry) => ({
      id: `sheet-${entry.id}`,
      sign: <EntrySign entry={entry} />,
      text: entry.text,
    }));
  return (
    <HelpPage {...{ lang, legend }} rows={[...ownRows(state, splice, lang), ...sheet]}>
      <GainList {...{ state, lang }} id="spliceosome" />
      <FurtherNote {...{ state, lang }} id="spliceosome" />
    </HelpPage>
  );
}
