import type { PlayerState } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import { useContext } from "react";
import { SLOT_POSITION } from "../cell/slots";
import { cellSlots } from "../game/cellSlots";
import { nextStep } from "../game/slideSteps";
import { fillText } from "../game/researchTree";
import { formatTimer, translate } from "../game/text";
import type { Lang } from "../game/text";
import { NucleusMenuContext, NucleusMenuShown, menuTrigger } from "../game/nucleusMenu";
import { isVisible } from "../game/unlock";
import { useHold } from "../game/useHold";
import { LineIcon } from "./LineIcon";
import "./CellSlots.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** Le bâtiment touché : il mène à sa page, ou ouvre sa fiche (ADR 0125). */
  readonly onPick: (id: OrganelleId) => void;
}

/**
 * Le Noyau, au cœur de la cellule (ADR 0104) : sur la gravure, une pastille porte son niveau
 * (G-06), ou le minuteur de son chantier (G-07), et l'icône de la file s'il en attend d'autres (G-60). Visé par
 * le prochain pas, il porte l'anneau signature et son nom (ADR 0140). Les autres organites sont
 * posés autour, sur la lame (composant Slide). Un toucher mène à sa page ; un appui long, le clic
 * droit ou la touche Menu ouvrent le menu de la lame (ADR 0137).
 */
export function CellSlots({ state, lang, onPick }: Props) {
  const open = useContext(NucleusMenuContext);
  const hold = useHold(open);
  const trigger = menuTrigger(open, useContext(NucleusMenuShown));
  if (!isVisible("buildSlots", state.tier)) return null;
  const t = (key: Parameters<typeof translate>[1]): string => translate(lang, key);
  const timers = isVisible("constructionTimer", state.tier);
  const core = cellSlots(state).filter((slot) => slot.id === "nucleus");
  const aimed = nextStep(state)?.id === "nucleus";
  return core.map((slot) => {
    const name = t(`organelle.${slot.id}.name`);
    const named = fillText(t("slide.organelle"), { o: name, n: slot.level });
    return (
      <button
        key={slot.id}
        type="button"
        className={`cell-core ${slot.looks}${aimed ? " is-aimed" : ""}`}
        style={SLOT_POSITION[slot.id]}
        aria-label={
          slot.queued === 0 ? named : fillText(t("slide.withQueue"), { o: named, n: slot.queued })
        }
        data-testid={`slot-${slot.id}`}
        {...trigger}
        {...hold}
        onClick={() => {
          onPick(slot.id);
        }}
      >
        {slot.endsAt !== null && timers ? (
          <span className="cell-core-timer">{formatTimer(slot.endsAt - state.now, lang)}</span>
        ) : (
          // Un niveau qui change remonte l'étiquette : elle sursaute.
          <span key={slot.level} className="cell-core-level" data-testid="nucleus-level">
            {slot.level}
          </span>
        )}
        {slot.queued > 0 && (
          <span
            className="cell-core-queued"
            aria-hidden="true"
            data-testid={`slot-queue-${slot.id}`}
          >
            <LineIcon name="queue" size={20} />
            {fillText(t("slide.queuedMark"), { n: slot.queued })}
          </span>
        )}
        {aimed && (
          <span className="cell-core-aim" aria-hidden="true">
            {name}
          </span>
        )}
      </button>
    );
  });
}
