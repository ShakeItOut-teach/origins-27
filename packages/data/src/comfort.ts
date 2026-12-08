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
] as const;
export type ComfortGesture = (typeof COMFORT_GESTURES)[number];
