/**
 * La pastille du Noyau en chantier peut-elle réunir le minuteur et la file (ADR 0152, décision
 * 15) ? Elle se pose sous la cellule ; si la file d'un organite attend dans la dernière case d'une
 * colonne de côté ou un coin du bas de la lame, là où elle se poserait (`CORE_CROWDING`, game/slideLayout.ts), elle se sépare en deux.
 * Calculé par la lame (ui/Slide.tsx), qui connaît la place des organites ; lu par le Noyau
 * (ui/CellSlots.tsx), posé dans la lame par App.
 */
import { createContext } from "react";

export const CoreRoom = createContext<boolean>(true);
