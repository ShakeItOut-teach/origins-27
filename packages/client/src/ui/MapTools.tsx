import { migrateBlocked } from "@o27/core";
import type { OceanCell, PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import type { CutIcon } from "../game/cutIcons";
import type { MapFilter } from "../game/mapFilter";
import { dockTools, topTools } from "../game/mapTools";
import type { DockTool, TopTool } from "../game/mapTools";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import { AutoHarvestButton } from "./AutoHarvestButton";
import { CutLegend } from "./CutLegend";
import { CutMarchesButton } from "./CutMarchesButton";
import type { CutOpen } from "./CutSheets";
import { LineIcon } from "./LineIcon";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly world: boolean;
  readonly filter: MapFilter;
  readonly onTable: () => void;
  readonly onFilter: (filter: MapFilter) => void;
  readonly onGoTo: (spot: OceanCell) => void;
  readonly onYou: () => void;
  readonly onOpen: (open: CutOpen) => void;
  readonly onOrder: (order: Order) => boolean;
  readonly onAutoNotice: () => void;
}

function RoundTool(props: {
  readonly testId: string;
  readonly label: string;
  readonly icon: CutIcon;
  readonly go?: boolean;
  readonly onPress: () => void;
}) {
  return (
    <button
      type="button"
      className={`glyph-button cut-round${props.go === true ? " is-go" : ""}`}
      aria-label={props.label}
      data-testid={props.testId}
      onClick={props.onPress}
    >
      <LineIcon name={props.icon} />
    </button>
  );
}

export function MapTools(props: Props) {
  const { state, world } = props;
  return (
    <>
      <div className="map-tools">
        {topTools(state, world).map((tool) => (
          <TopButton key={tool} {...props} tool={tool} />
        ))}
      </div>
      <div className="map-dock">
        {dockTools(state, world).map((tool) => (
          <DockButton key={tool} {...props} tool={tool} />
        ))}
      </div>
    </>
  );
}

function TopButton(props: Props & { readonly tool: TopTool }) {
  const { state, lang, world, onOpen } = props;
  if (props.tool === "legend") {
    return (
      <CutLegend
        lang={lang}
        tier={state.tier}
        view="cut"
        world={world}
        inAlliance={state.alliance !== null}
        filter={props.filter}
        onFilter={props.onFilter}
        onTable={isVisible("hunt", state.tier) ? props.onTable : null}
        onGoTo={world ? props.onGoTo : null}
      />
    );
  }
  return (
    <RoundTool
      testId="cut-rise"
      label={translate(lang, "action.migrate")}
      icon="rise"
      go={migrateBlocked(state) === null}
      onPress={() => {
        onOpen({ type: "rise" });
      }}
    />
  );
}

function DockButton(props: Props & { readonly tool: DockTool }) {
  const { state, lang } = props;
  switch (props.tool) {
    case "marches":
      return (
        <CutMarchesButton
          state={state}
          lang={lang}
          onOpen={() => {
            props.onOpen({ type: "marches" });
          }}
        />
      );
    case "you":
      return (
        <RoundTool
          testId="cut-you"
          label={translate(lang, "cut.toYou")}
          icon="cell"
          onPress={props.onYou}
        />
      );
    case "auto":
      return (
        <AutoHarvestButton
          lang={lang}
          on={state.autoHarvest}
          onOrder={props.onOrder}
          onNotice={props.onAutoNotice}
        />
      );
  }
}
