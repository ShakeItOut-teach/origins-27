/**
 * Une fiche peut se montrer de deux façons : comme une fiche qui monte du bas de l'écran, ou
 * comme la page d'un onglet (ADR 0062). Dans un onglet, ce contexte porte le numéro de planche
 * de la page (« Planche IV ») ; ailleurs, il vaut `null` et la fiche est une fiche.
 */
import { createContext } from "react";
import type { ReactElement } from "react";

export const PageFrame = createContext<string | null>(null);

/**
 * Le bandeau d'arrivée d'un bâtiment touché (ADR 0125) : tant qu'il est là, il prend la place du
 * titre de la page (« Planche », titre et filet), que la rangée des rubriques dit déjà. `null` :
 * la page montre son titre.
 */
export const PageArrival = createContext<ReactElement | null>(null);
