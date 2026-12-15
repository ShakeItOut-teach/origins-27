import { genesMissing } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { useState } from "react";
import { BALANCE } from "@o27/data";
import type { TextKey, TroopId } from "@o27/data";
import { geneMissingText, unfoldClosed } from "../game/centrosome";
import { fillText } from "../game/researchTree";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { TroopIcon } from "./icons";
import { LockIcon } from "./StatIcons";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly troop: TroopId;
  /** Ouvre l'onglet Évoluer, à la rubrique des gènes : là où l'on ouvre une cellule fille. */
  readonly onGenes: () => void;
}

/**
 * Une cellule fille encore fermée, à sa place dans l'ordre (demande du propriétaire, 15/12/2026 :
 * « cela donne du mystère ») : sa silhouette grise sous un cadenas, sans aucun chiffre. La toucher
 * ne l'ouvre pas : le jeu sonne sourd (`data-locked`, son `locked`). Son « ? » dit ce qui manque
 * pour l'ouvrir et mène aux gènes ; chaque ouverture est comptée (geste `lockedTroops`, C-17).
 */
export function LockedTroop({ state, lang, troop, onGenes }: Props) {
  const [why, setWhy] = useState(false);
  const t = (key: TextKey): string => translate(lang, key);
  const name = t(`troop.${troop}.name`);
  const family = BALANCE.troops[troop].family;
  const whyId = `troop-why-${troop}`;
  return (
    <li className="troop-card is-locked" data-testid={`troop-row-${troop}`}>
      <button
        type="button"
        className="troop-pick troop-locked"
        aria-disabled="true"
        aria-label={fillText(t("centro.locked.label"), { name })}
        data-locked=""
        data-testid={`troop-pick-${troop}`}
      >
        <TroopIcon id={troop} size={32} />
        <LockIcon />
      </button>
      <button
        type="button"
        className={`centro-help-open troop-lock-help${why ? " is-open" : ""}`}
        aria-label={fillText(t("centro.locked.why"), { name })}
        aria-expanded={why}
        aria-controls={whyId}
        data-testid={`troop-lock-help-${troop}`}
        onClick={() => {
          setWhy(unfoldClosed(why));
        }}
      >
        <span className="help-fold-mark" aria-hidden="true">
          {t("research.helpFoldMark")}
        </span>
      </button>
      <p className="troop-lock-why" id={whyId} hidden={!why} data-testid={`troop-how-${troop}`}>
        {family !== null && geneMissingText(genesMissing(state, troop), family, lang)}{" "}
        <button
          type="button"
          className="link-button"
          data-testid={`troop-genes-${troop}`}
          onClick={onGenes}
        >
          {t("research.seeGenes")} →
        </button>
      </p>
    </li>
  );
}
