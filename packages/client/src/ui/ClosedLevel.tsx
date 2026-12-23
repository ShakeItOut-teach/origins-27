import type { ClosedRank } from "@o27/core";
import { touchClosed } from "../game/centrosomeView";
import { followRankPath, levelPathText } from "../game/rankResearch";
import { fillText, translate } from "../game/text";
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
  /** Ouvre la rubrique Troupes de l'onglet Cellule : là où se recherchent les niveaux. */
  readonly onResearch: () => void;
  /** Une de ses silhouettes a été touchée : ce qui manque se marque. */
  readonly asked: boolean;
  /** Une silhouette touchée : la page retient le niveau. */
  readonly onAsk: (rank: number) => void;
}

export function ClosedLevel({ level, now, lang, onResearch, asked, onAsk }: Props) {
  const why = `closed-why-${String(level.rank)}`;
  return (
    <li
      className="troop-closed"
      data-asked={asked ? "" : undefined}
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
              onAsk(level.rank);
            }}
          >
            <TroopIcon id={troop} size={24} />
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
