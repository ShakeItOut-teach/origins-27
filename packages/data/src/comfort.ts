import { z } from "zod";

/**
 * QV-12 : un chantier, une évolution ou des naissances qu'on vient de lancer s'annulent pendant
 * ce temps-là, tout rendu (ADR 0082).
 */
export const UNDO = z.strictObject({ seconds: z.number().int().positive() }).parse({ seconds: 60 });

/**
 * Le confort de jeu (ADR 0082) : ce qu'on en mesure (règle C-17). Chaque amélioration ajoute ici
 * ses gestes : des totaux par jour et par palier, rien de personnel.
 */
export const COMFORT_GESTURES = [
  // QV-02 : la pastille « rien ne tourne » apparaît sur un onglet…
  "queueIdleSeen",
  // … puis s'éteint pendant la visite, le plus souvent parce qu'un chantier est lancé.
  "queueIdleFix",
  // QV-03 : un onglet ouvert avec les touches 1 à 7, sur ordinateur…
  "keyTab",
  // … et le bouton principal d'une fiche touché avec Entrée.
  "keyGo",
  // QV-04 : une ligne de récoltes regroupées dépliée dans les rapports.
  "harvestGroupOpen",
  // QV-05 : les rapports d'un seul rival affichés, en touchant son nom.
  "reportsFoe",
  // QV-06 : « Renforcer » touché sous une défaite qui dit la force qui manquait.
  "lossFix",
  // QV-07 : un envoi parti avec la dernière troupe proposée, sans retouche.
  "troopKept",
  // QV-08 : « Refaire » touché depuis un rapport, et l'envoi accepté.
  "again",
  // QV-09 : « Ouvrir les n coffres » touché, et les coffres ouverts d'un geste.
  "chestAll",
  // QV-10 : une quête finie et oubliée devenue coffre au changement de jour (le moteur le fait déjà).
  "questKept",
  // QV-12 : « Annuler » touché dans la minute qui suit un lancement, tout rendu.
  "undo",
] as const;
export type ComfortGesture = (typeof COMFORT_GESTURES)[number];
