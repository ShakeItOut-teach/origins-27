import { migrateBlocked } from "@o27/core";
import type { OceanCell, PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import type { CutIcon } from "../game/cutIcons";
import type { MapFilter } from "../game/mapFilter";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { isOrderOpen, isVisible } from "../game/unlock";
import { AutoHarvestButton } from "./AutoHarvestButton";
import { CutGoTo } from "./CutGoTo";
import { CutLegend } from "./CutLegend";
import { CutMarchesButton } from "./CutMarchesButton";
import type { CutOpen } from "./CutSheets";
import { LineIcon } from "./LineIcon";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly world: boolean;
  readonly far: boolean;
  readonly filter: MapFilter;
  readonly onFar: (far: boolean) => void;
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
  const { far } = props;
  return (
    <>
      <div className="map-tools">
        <ViewTools {...props} />
        <CutLegend
          lang={props.lang}
          tier={props.state.tier}
          view="cut"
          world={far}
          inAlliance={props.state.alliance !== null}
          filter={props.filter}
          onFilter={props.onFilter}
        />
      </div>
      <Dock {...props} />
    </>
  );
}

function ViewTools(props: Props) {
  const { state, lang, world, far } = props;
  const t = translate.bind(null, lang);
  return (
    <>
      {world &&
        (far ? (
          <RoundTool
            testId="map-to-drop"
            label={t("map.toDrop")}
            icon="drop"
            go
            onPress={() => {
              props.onFar(false);
            }}
          />
        ) : (
          <RoundTool
            testId="map-to-ocean"
            label={t("map.toOcean")}
            icon="ocean"
            go
            onPress={() => {
              props.onFar(true);
            }}
          />
        ))}
      {far && isOrderOpen("migrate", state.tier) && (
        <RoundTool
          testId="cut-rise"
          label={t("action.migrate")}
          icon="rise"
          go={migrateBlocked(state) === null}
          onPress={() => {
            props.onOpen({ type: "rise" });
          }}
        />
      )}
      {far && <CutGoTo lang={lang} onGo={props.onGoTo} />}
      {isVisible("hunt", state.tier) && (
        <RoundTool
          testId="map-to-table"
          label={t("cut.toTable")}
          icon="table"
          onPress={props.onTable}
        />
      )}
    </>
  );
}

function Dock(props: Props) {
  const { state, lang, far } = props;
  return (
    <div className="map-dock">
      <CutMarchesButton
        state={state}
        lang={lang}
        onOpen={() => {
          props.onOpen({ type: "marches" });
        }}
      />
      {far && (
        <RoundTool
          testId="cut-you"
          label={translate(lang, "cut.toYou")}
          icon="cell"
          onPress={props.onYou}
        />
      )}
      {!far && isVisible("autoHarvest", state.tier) && (
        <AutoHarvestButton
          lang={lang}
          on={state.autoHarvest}
          onOrder={props.onOrder}
          onNotice={props.onAutoNotice}
        />
      )}
    </div>
  );
}
