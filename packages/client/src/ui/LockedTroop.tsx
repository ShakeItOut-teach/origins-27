import { rankNeeds } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { useState } from "react";
import { BALANCE } from "@o27/data";
import type { TextKey, TroopId } from "@o27/data";
import { unfoldClosed } from "../game/centrosome";
import { followRankPath } from "../game/rankResearch";
import { fillText } from "../game/researchTree";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { TroopIcon } from "./icons";
import { MissingBuildings } from "./MissingBuildings";
import { OrganelleGlyph } from "./OrganelleGlyph";
import { LockIcon } from "./StatIcons";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly troop: TroopId;
  /** Ouvre l'onglet Évoluer, à la rubrique des cellules filles : là où se recherchent les niveaux. */
  readonly onResearch: () => void;
}

/**
 * Une cellule fille encore fermée, à sa place dans l'ordre (demande du propriétaire, 15/12/2026 :
 * « cela donne du mystère ») : sa silhouette grise sous un cadenas, sans aucun chiffre. La toucher
 * ne l'ouvre pas : le jeu sonne sourd (`data-locked`, son `locked`). Son « ? » dit ce qui manque
 * pour l'ouvrir : les bâtiments à monter (ADR 0112 : les niveaux des bâtiments seulement), puis la
 * recherche de son niveau au Réticulum, où il mène. Chaque ouverture est comptée (geste
 * `lockedTroops`, C-17).
 */
export function LockedTroop({ state, lang, troop, onResearch }: Props) {
  const [why, setWhy] = useState(false);
  const t = (key: TextKey): string => translate(lang, key);
  const name = t(`troop.${troop}.name`);
  const rank = BALANCE.troops[troop].rank;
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
      <div className="troop-lock-why" id={whyId} hidden={!why} data-testid={`troop-how-${troop}`}>
        <MissingBuildings lang={lang} missing={rankNeeds(state, rank)} />
        <button
          type="button"
          className="link-button rank-path"
          data-testid={`troop-research-${troop}`}
          onClick={() => {
            followRankPath(onResearch);
          }}
        >
          <OrganelleGlyph id="reticulum" />
          {fillText(t("ranks.path"), { n: rank, o: t("organelle.reticulum.name") })}
        </button>
      </div>
    </li>
  );
}
