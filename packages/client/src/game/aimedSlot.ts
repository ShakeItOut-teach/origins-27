/**
 * L'organite que vise le prochain pas, calculé une fois par CellStage et seulement à l'écran
 * (F-16) : le Noyau de la lame (CellSlots, posé par App) le lit ici au lieu de le recalculer.
 */
import type { OrganelleId } from "@o27/data";
import { createContext } from "react";

export const AimedSlot = createContext<OrganelleId | null>(null);
