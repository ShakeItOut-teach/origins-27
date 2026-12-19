/**
 * Ce qu'une fiche montre sous son titre quand elle s'ouvre depuis la carte (ADR 0141) : la
 * gravure de la cible et qui elle est. Sans carte autour, rien.
 */
import { createContext } from "react";
import type { ReactNode } from "react";

export const SheetLead = createContext<ReactNode>(null);
