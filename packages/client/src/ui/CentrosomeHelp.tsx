import type { PlayerState } from "@o27/core";
import type { ReactNode } from "react";
import { BALANCE, TROOP_ROLE_KEYS } from "@o27/data";
import type { TroopId } from "@o27/data";
import { centrosomeSheetLegend, helpItems, hungerNow } from "../game/centrosomeView";
import type { HelpItem } from "../game/centrosomeView";
import { centrosomeText } from "../game/centrosomeText";
import type { PageTextKey } from "../game/centrosomeText";
import { fillText } from "../game/text";
import type { Lang } from "../game/text";
import type { useLegend } from "../game/useLegend";
import { EntrySign } from "./EntrySign";
import { FurtherNote } from "./FurtherNote";
import { GainList } from "./GainList";
import { HelpPage } from "./HelpPage";
import { ResourceIcon, TroopIcon } from "./icons";
import { LineIcon } from "./LineIcon";
import type { LineIconName } from "./LineIcon";
import { OrganelleGlyph } from "./OrganelleGlyph";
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
  locked: "splice.help.locked",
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
  if (item === "locked") return <OrganelleGlyph id="spliceosome" />;
  if (item === "head") return <StatGlyph name="owned" />;
  if (item === "attack" || item === "defense") return <StatGlyph name={item} />;
  if (item === "cost") return <ResourceIcon id="sugar" />;
  if (item === "levels") return <RankTag rank={1} />;
  return <TroopIcon id={drawn} size={24} />;
}

export function CentrosomeHelp(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly legend: ReturnType<typeof useLegend>;
  readonly picked: TroopId | null;
  readonly drawn: TroopId;
  readonly short: boolean;
}) {
  const { state, lang, legend, picked, short } = props;
  const hunger = hungerNow(state, lang);
  const items = helpItems(state, { picked, short: short || hunger?.short === true });
  const rows = items.map((item) => ({
    id: item,
    sign: sign(item, props.drawn),
    text: phrase(item, picked, lang),
  }));
  const sheet = centrosomeSheetLegend(state, picked, lang).map((entry) => ({
    id: `sheet-${entry.id}`,
    sign: <EntrySign entry={entry} />,
    text: entry.text,
  }));
  return (
    <HelpPage {...{ lang, legend }} rows={[...rows, ...sheet]}>
      <TroopSummary {...{ state, lang, hunger }} />
      <GainList state={state} id="nursery" lang={lang} />
      <FurtherNote state={state} id="nursery" lang={lang} />
    </HelpPage>
  );
}
