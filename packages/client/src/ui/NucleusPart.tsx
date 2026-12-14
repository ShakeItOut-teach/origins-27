import { nucleusPercent } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { Order, TextKey } from "@o27/data";
import { takePigment } from "../game/pigment";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { PigmentPicker } from "./PigmentPicker";
import "./NucleusPart.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly canUpgrade: boolean;
  readonly onOrder: (order: Order) => void;
}

/**
 * Ce que la fiche du Noyau montre en plus : son bonus et le nuancier : le Noyau commande la
 * cellule, sa teinte comprise (ADR 0075). Les évolutions vivent au Plasmide (ADR 0104).
 */
export function NucleusPart({ state, lang, canUpgrade, onOrder }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const level = state.organelles.nucleus;
  return (
    <>
      {canUpgrade && level > 1 && (
        <p className="sheet-level" data-testid="nucleus-bonus">
          {t("nucleus.bonus").replace("{n}", String(nucleusPercent(state, "sugarProduction")))}
        </p>
      )}
      {/* Le nuancier est là dès le palier 0, comme son ordre : rien à débloquer (ADR 0075). */}
      <div className="nucleus-pigment" data-testid="nucleus-pigment">
        <PigmentPicker
          lang={lang}
          picked={state.pigment}
          onPick={(pigment) => {
            takePigment(onOrder, pigment, { birth: false, current: state.pigment });
          }}
        />
        <p className="sheet-note">{t("pigment.change")}</p>
      </div>
    </>
  );
}
