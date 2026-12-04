/**
 * Une fiche peut se montrer de deux façons : comme une fiche qui monte du bas de l'écran, ou
 * comme la page d'un onglet (ADR 0062). Dans un onglet, ce contexte porte le numéro de planche
 * de la page (« Planche IV ») ; ailleurs, il vaut `null` et la fiche est une fiche.
 */
import { createContext } from "react";

export const PageFrame = createContext<string | null>(null);
