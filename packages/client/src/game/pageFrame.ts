/**
 * Une fiche peut se montrer de deux façons : comme une fiche qui monte du bas de l'écran, ou
 * comme la page d'un onglet (ADR 0062). Dans un onglet, ce contexte vaut vrai : la fiche devient
 * une page, son titre lu à voix haute seulement (ADR 0128).
 */
import { createContext } from "react";
import type { ReactElement } from "react";

export const PageFrame = createContext(false);

/**
 * Le bandeau d'arrivée d'un bâtiment touché (ADR 0125) : tant qu'il est là, il se pose en haut de
 * la page, à la place qu'avait son titre. `null` : la page commence par son contenu.
 */
export const PageArrival = createContext<ReactElement | null>(null);
