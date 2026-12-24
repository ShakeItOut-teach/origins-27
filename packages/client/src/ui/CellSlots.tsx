import type { PlayerState } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import { useContext } from "react";
import { SLOT_POSITION } from "../cell/slots";
import { cellSlots } from "../game/cellSlots";
import { AimedSlot } from "../game/aimedSlot";
import { slotSpoken, spokenLeft } from "../game/cellFacts";
import type { Lang } from "../game/text";
import { NucleusMenuContext, NucleusMenuShown, menuTrigger } from "../game/nucleusMenu";
import { isVisible } from "../game/unlock";
import { useHold } from "../game/useHold";
import { SlotLevel } from "./SlotMarks";
import "./CellSlots.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** Le bâtiment touché : il mène à sa page, ou ouvre sa fiche (ADR 0125). */
  readonly onPick: (id: OrganelleId) => void;
}

export function CellSlots({ state, lang, onPick }: Props) {
  const open = useContext(NucleusMenuContext);
  const hold = useHold(open);
  const trigger = menuTrigger(open, useContext(NucleusMenuShown));
  const aimedSlot = useContext(AimedSlot);
  if (!isVisible("buildSlots", state.tier)) return null;
  const timers = isVisible("constructionTimer", state.tier);
  const core = cellSlots(state).filter((slot) => slot.id === "nucleus");
  const aimed = aimedSlot === "nucleus";
  return core.map((slot) => (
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
      <SlotLevel level={slot.level} prefix="cell-core" testId="nucleus-level" />
    </button>
  ));
}
