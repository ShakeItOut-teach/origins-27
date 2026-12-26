/**
 * Les médaillons des bâtiments sur la cellule (ADR 0104) : lesquels existent à ce palier, et ce
 * que chacun montre. Le dessin est dans `ui/CellSlots.tsx`.
 */
import { organelleOpen } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { ORGANELLE_IDS } from "@o27/data";
import type { OrganelleId } from "@o27/data";
import { canAfford } from "./afford";
import type { Movable } from "./slidePlace";
import { isVisible } from "./unlock";

/** Ce que montre un médaillon. */
export interface SlotLook {
  readonly id: OrganelleId;
  readonly level: number;
  /** La fin du chantier en cours sur ce bâtiment, ou `null`. */
  readonly endsAt: number | null;
  /** Les niveaux de ce bâtiment qui attendent dans la file des chantiers. */
  readonly queued: number;
  /** Les états du médaillon, pour sa feuille de style : `is-core`, `is-built`… */
  readonly looks: string;
}

export type RingSlot = SlotLook & { readonly id: Movable };

export function ringSlots(state: PlayerState): RingSlot[] {
  const ring = cellSlots(state).filter((slot): slot is RingSlot => slot.id !== "nucleus");
  if (isVisible("buildSlots", state.tier)) return ring;
  return isVisible("heroes", state.tier) ? ring.filter((slot) => slot.id === "symbiosome") : [];
}

export function coreSlots(state: PlayerState): SlotLook[] {
  if (!isVisible("buildSlots", state.tier)) return [];
  return cellSlots(state).filter((slot) => slot.id === "nucleus");
}

/** Les médaillons à poser : seuls les bâtiments que le palier a ouverts existent à l'écran. */
export function cellSlots(state: PlayerState): SlotLook[] {
  return ORGANELLE_IDS.filter((id) => organelleOpen(state, id)).map((id) => {
    const level = state.organelles[id];
    const building = state.construction?.organelle === id ? state.construction : null;
    // Une case libre que l'on peut payer tout de suite appelle le doigt.
    const ready = level === 0 && state.construction === null && canAfford(state, id, 1);
    const looks = [
      id === "nucleus" ? "is-core" : "",
      level > 0 ? "is-built" : "",
      building === null ? "" : "is-building",
      ready ? "is-ready" : "",
    ].filter((look) => look !== "");
    return {
      id,
      level,
      endsAt: building?.endsAt ?? null,
      queued: state.buildQueue.filter((entry) => entry.organelle === id).length,
      looks: looks.join(" "),
    };
  });
}
