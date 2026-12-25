/**
 * Une fiche peut se montrer de deux façons : comme une fiche qui monte du bas de l'écran, ou
 * comme la page d'un onglet (ADR 0062). Dans un onglet, ce contexte vaut vrai : la fiche devient
 * une page, son titre lu à voix haute seulement (ADR 0128).
 */
import { createContext, useContext } from "react";
import type { ReactElement, ReactNode } from "react";

export const PageFrame = createContext(false);

export const PageArrival = createContext<((help?: ReactNode) => ReactElement) | null>(null);

export const useArrived = (): boolean => useContext(PageArrival) !== null;
