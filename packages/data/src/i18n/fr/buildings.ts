/**
 * Textes français des quatre bâtiments venus avec l’ADR 0104 (Plasmide, Réticulum, Symbiosome,
 * Jonctions), du refus qui dit ce qui manque pour jouer une mécanique, et des gestes comptés
 * sur leurs liens (règle C-17).
 */
export const frBuildings = {
  "organelle.plasmid.name": "Plasmide",
  "organelle.plasmid.role":
    "Le carnet des gènes\u00A0: il ouvre vos lignes de gènes suivantes et exprime les évolutions. Plus il est haut, moins une ligne de gènes coûte, et plus loin une évolution peut aller.",
  "organelle.reticulum.name": "Réticulum",
  "organelle.reticulum.role":
    "Le laboratoire\u00A0: il ouvre la recherche militaire et celle des niveaux des cellules filles. Chaque niveau accélère les évolutions et cette recherche.",
  "lexicon.reticulum":
    "Un réseau de membranes replié près du noyau, où la cellule assemble ses protéines.",
  "organelle.symbiosome.name": "Symbiosome",
  "organelle.symbiosome.role":
    "La maison des héros\u00A0: ils y vivent dès le début. Chaque niveau rend vos attaques plus fortes, à travers le héros placé à l’attaque, tant que vos héros n’ont pas atteint leur part la plus haute dans l’armée.",
  "building.heroesLink": "Vos héros et leurs coffres",
  "organelle.junctions.name": "Jonctions",
  "organelle.junctions.role":
    "L’ambassade\u00A0: elle permet de changer de bannière. Chaque niveau ajoute des dons par jour et renforce l’aide de vos alliés.",
  "lexicon.junctions":
    "De tout petits canaux qui relient deux cellules voisines, pour qu’elles partagent ce qu’elles ont.",
  "refusal.missing": "Il vous manque\u00A0: {list}",
  "refusal.missingItem": "{o} {n}",
  "refusal.missingJoin": ", ",
  "refusal.missingMoreOne": "et un autre",
  "refusal.missingMore": "et {n} autres",
  "building.arrivalOpen": "Ouvrir",
  "gesture.buildingHomeLink": "Fiche d’un organite\u00A0: «\u00A0On y trouve\u00A0» touché",
  "gesture.buildingToHome": "Organite touché\u00A0: sa page ouverte",
  "gesture.arrivalBand": "Bandeau d’arrivée touché\u00A0: la fiche ouverte",
  "gesture.missingBuildingLink": "Refus\u00A0: organite manquant touché",
  "gesture.missingMoreLink": "Refus\u00A0: «\u00A0et n autres\u00A0» touché",
} as const;
