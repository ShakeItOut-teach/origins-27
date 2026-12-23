import type { OceanCell, PlayerState } from "@o27/core";
import type { Order, TextKey } from "@o27/data";
import type { CutBand } from "../game/cutLayout";
import type { CutCamera } from "../game/useCutCamera";
import { rulerTicks, zoomLevel } from "../game/cutZoom";
import type { MapFilter } from "../game/mapFilter";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import { useCutScroll } from "../game/useCutView";
import { AutoHarvestButton } from "./AutoHarvestButton";
import { CutDepth } from "./CutDepth";
import { CutGoTo } from "./CutGoTo";
import { CutLegend } from "./CutLegend";
import { CutRuler } from "./CutRuler";
import { LineIcon } from "./LineIcon";

/**
 * Ce qui reste posé sur la coupe quand elle défile : la légende et ses calques en haut, la règle
 * aux bords, la jauge des zones et le zoom à droite ; en bas, « Aller à… », le bouton qui ramène à
 * votre cellule, la récolte automatique quand elle est débloquée, et l'astuce d'un appui long
 * tant qu'il n'a pas servi (G-19). Les outils de l'océan n'existent qu'une fois l'océan ouvert.
 */
export function CutControls(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly world: boolean;
  readonly bands: readonly CutBand[];
  readonly camera: CutCamera;
  readonly filter: MapFilter;
  /** L'astuce à dire ; `null` quand les appuis longs ont servi. */
  readonly tip: TextKey | null;
  readonly onFilter: (filter: MapFilter) => void;
  readonly onGoTo: (spot: OceanCell) => void;
  readonly onOrder: (order: Order) => boolean;
  readonly onAutoNotice: () => void;
}) {
  const { state, lang, world, camera } = props;
  const autoHarvest = isVisible("autoHarvest", state.tier) ? state.autoHarvest : null;
  // De loin, les cibles sont des points qu'on ne touche pas : la ligne le dit.
  const tip = world && zoomLevel(camera.k) === "far" ? "label.worldHint" : props.tip;
  return (
    <>
      {world && (
        <CutRuler view={camera.view} scroller={camera.scroller} you={camera.you} k={camera.k} />
      )}
      <CutLegend
        lang={lang}
        tier={state.tier}
        view="cut"
        world={world}
        inAlliance={state.alliance !== null}
        filter={props.filter}
        onFilter={props.onFilter}
      />
      {world && <ScrolledDepth camera={camera} bands={props.bands} lang={lang} />}
      <div
        className={`cut-corner${autoHarvest !== null ? " has-auto" : ""}${world ? " has-goto" : ""}`}
      >
        {tip !== null && (
          <p className="cut-tip" data-testid="cut-tip" data-see="tip">
            {translate(lang, tip)}
          </p>
        )}
        {autoHarvest !== null && (
          <AutoHarvestButton
            lang={lang}
            on={autoHarvest}
            onOrder={props.onOrder}
            onNotice={props.onAutoNotice}
          />
        )}
        {world && <CutGoTo lang={lang} onGo={props.onGoTo} />}
        <button
          type="button"
          className="glyph-button cut-round cut-you"
          aria-label={translate(lang, "cut.toYou")}
          data-testid="cut-you"
          onClick={camera.toYou}
        >
          <LineIcon name="cell" />
        </button>
      </div>
    </>
  );
}

/** La jauge, dont les graduations suivent le défilement : elle seule le lit, pas les contrôles (F-16). */
function ScrolledDepth(props: {
  readonly camera: CutCamera;
  readonly bands: readonly CutBand[];
  readonly lang: Lang;
}) {
  const { camera } = props;
  const { top } = useCutScroll(camera.scroller);
  return (
    <CutDepth
      bands={props.bands}
      lang={props.lang}
      onGo={camera.goR}
      onZoomIn={camera.zoomIn}
      onZoomOut={camera.zoomOut}
      ticks={rulerTicks(
        (top - camera.you.y) / camera.k,
        camera.view.height / camera.k,
        camera.k,
      ).map((tick) => ({ y: tick.at * camera.view.height, value: tick.value }))}
    />
  );
}
