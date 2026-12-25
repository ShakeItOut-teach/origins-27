/**
 * Textes français des quatre bâtiments venus avec l’ADR 0104 (Plasmide, Réticulum, Symbiosome,
 * Jonctions), du refus qui dit ce qui manque pour jouer une mécanique, et des gestes comptés
 * sur leurs liens (règle C-17).
 */
export const frBuildings = {
  "organelle.plasmid.name": "Plasmide",
  "organelle.plasmid.role": "Ouvre vos gènes et vos évolutions.",
  "organelle.reticulum.name": "Réticulum",
  "organelle.reticulum.role": "Ouvre des cellules filles plus fortes.",
  "lexicon.reticulum":
    "Un réseau de membranes replié près du noyau, où la cellule assemble ses protéines.",
  "organelle.symbiosome.name": "Symbiosome",
  "organelle.symbiosome.role": "Abrite vos héros et renforce vos attaques.",
  "organelle.junctions.name": "Jonctions",
  "organelle.junctions.role": "Renforce l’aide de vos alliés.",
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
