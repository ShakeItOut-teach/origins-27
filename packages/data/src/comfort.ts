import { z } from "zod";

/**
 * QV-12 : un chantier, une évolution ou des naissances qu'on vient de lancer s'annulent pendant
 * ce temps-là, tout rendu (ADR 0082).
 */
export const UNDO = z.strictObject({ seconds: z.number().int().positive() }).parse({ seconds: 60 });

/**
 * QV-18 : la part des espèces qui ont choisi une mutation ne se montre qu'à partir de ce nombre
 * de joueurs ayant choisi, pour ne trahir le choix de personne (ADR 0082).
 */
export const MUTATION_SHARE = z
  .strictObject({ minPlayers: z.number().int().min(2) })
  .parse({ minPlayers: 20 });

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
  // QV-14 : « Masquer » touché sous le message d'un joueur du banc.
  "chatHide",
  // QV-15 : « Répondre » touché (le message est cité)…
  "chatQuote",
  // … et « Retirer » touché sous son propre message.
  "chatTakeBack",
  // QV-17 : le Muséum filtré par saison ou par stade atteint.
  "museumFilter",
  // QV-19 : « J'ai déjà joué », les tutos finis une saison d'avant passés d'un coup.
  "tutoSkipAll",
  // QV-16 : un calque de la carte allumé ou éteint.
  "mapFilter",
  // QV-18 : la part des espèces qui ont choisi une mutation, lue sous le choix.
  "mutationShare",
  // QV-20 : le jeu ouvert en touchant une notification sur le téléphone.
  "notifyOpen",
] as const;
export type ComfortGesture = (typeof COMFORT_GESTURES)[number];

/**
 * La discussion du banc (QV-14, QV-15) : au plus `hideMax` joueurs masqués par joueur et par
 * saison ; son propre message se retire pendant `takeBackSeconds` ; « Répondre » cite au plus
 * `quoteLength` caractères du message.
 */
export const CHAT_COMFORT = z
  .strictObject({
    hideMax: z.number().int().min(1).max(200),
    takeBackSeconds: z.number().int().positive().max(600),
    quoteLength: z.number().int().min(10).max(100),
  })
  .parse({ hideMax: 50, takeBackSeconds: 120, quoteLength: 60 });
