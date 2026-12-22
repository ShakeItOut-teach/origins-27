import type { PlayerState } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import { useContext } from "react";
import { SLOT_POSITION } from "../cell/slots";
import { cellSlots } from "../game/cellSlots";
import { AimedSlot } from "../game/aimedSlot";
import { CoreRoom } from "../game/coreRoom";
import { buildLeft, joinedMarks, slotSpoken, spokenLeft } from "../game/cellFacts";
import type { Lang } from "../game/text";
import { NucleusMenuContext, NucleusMenuShown, menuTrigger } from "../game/nucleusMenu";
import { isVisible } from "../game/unlock";
import { useHold } from "../game/useHold";
import { SlotMarks } from "./SlotMarks";
import "./CellSlots.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** Le bâtiment touché : il mène à sa page, ou ouvre sa fiche (ADR 0125). */
  readonly onPick: (id: OrganelleId) => void;
}

/**
 * Le Noyau, au cœur de la cellule (ADR 0104) : son niveau détouré au milieu du médaillon (G-06) ;
 * en chantier, le minuteur, réuni à l'icône de la file s'il en attend d'autres (G-07, G-60), sous
 * la cellule (ADR 0152, décision 15) ; la file seule, au-dessus de lui. Visé par
 * le prochain pas, il porte l'anneau signature et son nom (ADR 0151). Les autres organites sont
 * posés autour, sur la lame (composant Slide). Un toucher mène à sa page ; un appui long, le clic
 * droit ou la touche Menu ouvrent le menu de la lame (ADR 0150).
 */
export function CellSlots({ state, lang, onPick }: Props) {
  const open = useContext(NucleusMenuContext);
  const hold = useHold(open);
  const trigger = menuTrigger(open, useContext(NucleusMenuShown));
  const aimedSlot = useContext(AimedSlot);
  const room = useContext(CoreRoom);
  if (!isVisible("buildSlots", state.tier)) return null;
  const timers = isVisible("constructionTimer", state.tier);
  const core = cellSlots(state).filter((slot) => slot.id === "nucleus");
  const aimed = aimedSlot === "nucleus";
  return core.map((slot) => {
    const left = buildLeft(lang, slot, state.now, timers);
    return (
      <button
        key={slot.id}
        type="button"
        className={`cell-core ${slot.looks}${aimed ? " slot-aimed signature-ring" : ""}`}
        style={SLOT_POSITION[slot.id]}
        aria-label={slotSpoken(lang, slot, spokenLeft(lang, slot, state.now, timers))}
        data-testid={`slot-${slot.id}`}
        data-aimed={aimed ? "true" : undefined}
        {...trigger}
        {...hold}
        onClick={() => {
          onPick(slot.id);
        }}
      >
        <SlotMarks
          lang={lang}
          slot={slot}
          left={left}
          aimed={aimed}
          prefix="cell-core"
          levelTestId="nucleus-level"
          joined={joinedMarks(left, slot.queued, room)}
        />
      </button>
    );
  });
}
