import { nucleusPercent } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { TextKey } from "@o27/data";
import type { ResearchPart } from "../game/research";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly canUpgrade: boolean;
  /** Ouvre l'onglet Évoluer à la bonne rubrique. */
  readonly onResearch: (part: ResearchPart) => void;
}

/** Ce que la fiche du Noyau montre en plus : son bonus, et le chemin vers les évolutions. */
export function NucleusPart({ state, lang, canUpgrade, onResearch }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const level = state.organelles.nucleus;
  return (
    <>
      {canUpgrade && level > 1 && (
        <p className="sheet-level" data-testid="nucleus-bonus">
          {t("nucleus.bonus").replace("{n}", String(nucleusPercent(state, "sugarProduction")))}
        </p>
      )}
      {isVisible("evolutions", state.tier) && (
        <button
          type="button"
          className="button button-quiet"
          data-testid="nucleus-research"
          onClick={() => {
            onResearch("cell");
          }}
        >
          {t("research.seeEvolutions")} →
        </button>
      )}
    </>
  );
}
