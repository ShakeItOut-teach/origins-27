import type { ClosedRank } from "@o27/core";
import { useState } from "react";
import { touchClosed } from "../game/centrosomeView";
import { fillText } from "../game/researchTree";
import { followRankPath, levelPathText } from "../game/rankResearch";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { MissingBuildings } from "./MissingBuildings";
import { OrganelleGlyph } from "./OrganelleGlyph";
import { TroopIcon } from "./icons";
import { StatGlyph } from "./TroopFigure";
import "./ClosedLevel.css";

interface Props {
  readonly level: ClosedRank;
  readonly now: number;
  readonly lang: Lang;
  /** Ouvre l'onglet Évoluer, à la rubrique des troupes : là où se recherchent les niveaux. */
  readonly onResearch: () => void;
}

/**
 * Un niveau de cellules filles encore fermé (ADR 0131) : ses silhouettes grises, chacune sous
 * un petit cadenas gravé, sans nom ni chiffre ; le mystère reste. Une silhouette touchée est un
 * bouton éteint : elle sonne `refuse` (G-22), le geste est compté, et ce qui manque, écrit
 * dessous, se marque. Ce qui manque se lit toujours, sans le « ? » (F-03, G-13) : les organites à
 * monter (ADR 0104), puis la recherche du niveau, au Réticulum.
 */
export function ClosedLevel({ level, now, lang, onResearch }: Props) {
  const [asked, setAsked] = useState(false);
  const why = `closed-why-${String(level.rank)}`;
  return (
    <li
      className={`troop-closed${asked ? " is-asked" : ""}`}
      data-testid={`troop-closed-${String(level.rank)}`}
    >
      <span className="troop-closed-figures">
        {level.troops.map((troop) => (
          <button
            key={troop}
            type="button"
            className="troop-closed-sign"
            aria-disabled="true"
            aria-describedby={why}
            aria-label={fillText(translate(lang, "centro.closed.voice"), { n: level.rank })}
            data-testid={`troop-locked-${troop}`}
            onClick={() => {
              touchClosed();
              setAsked(true);
            }}
          >
            <TroopIcon id={troop} size={24} locked />
            <StatGlyph name="lock" />
          </button>
        ))}
      </span>
      <span className="troop-closed-why" id={why}>
        <MissingBuildings lang={lang} missing={level.missing} limit={2} />
        <button
          type="button"
          className="link-button troop-closed-path"
          data-testid={`rank-path-${String(level.rank)}`}
          onClick={() => {
            followRankPath(onResearch);
          }}
        >
          <OrganelleGlyph id="reticulum" />
          {levelPathText(level, now, lang)}
        </button>
      </span>
    </li>
  );
}
