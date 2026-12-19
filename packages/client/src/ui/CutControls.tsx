import type { PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import type { CutBand } from "../game/cutLayout";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import { AutoHarvestButton } from "./AutoHarvestButton";
import { CutDepth } from "./CutDepth";
import { CutLegend } from "./CutLegend";
import { LineIcon } from "./LineIcon";

/**
 * Ce qui reste posé sur la coupe quand elle défile : la légende en haut, la jauge des zones à
 * droite, en bas le bouton qui ramène à votre cellule, la récolte automatique quand elle est
 * débloquée, et l'astuce de l'appui long tant qu'il n'a pas servi (G-19).
 */
export function CutControls(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly world: boolean;
  readonly bands: readonly CutBand[];
  /** L'appui long n'a pas encore servi : l'astuce le dit. */
  readonly tip: boolean;
  readonly onGo: (y: number) => void;
  readonly onYou: () => void;
  readonly onOrder: (order: Order) => boolean;
}) {
  const { state, lang } = props;
  const autoHarvest = isVisible("autoHarvest", state.tier) ? state.autoHarvest : null;
  return (
    <>
      <CutLegend lang={lang} world={props.world} />
      {props.world && <CutDepth bands={props.bands} lang={lang} onGo={props.onGo} />}
      <button
        type="button"
        className="glyph-button cut-round cut-you"
        aria-label={translate(lang, "cut.toYou")}
        data-testid="cut-you"
        onClick={props.onYou}
      >
        <LineIcon name="position" />
      </button>
      {autoHarvest !== null && (
        <AutoHarvestButton lang={lang} on={autoHarvest} onOrder={props.onOrder} />
      )}
      {props.tip && <p className="cut-tip">{translate(lang, "cut.tip")}</p>}
    </>
  );
}
