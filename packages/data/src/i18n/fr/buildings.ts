/**
 * Textes français des quatre bâtiments venus avec l’ADR 0104 (Plasmide, Réticulum, Symbiosome,
 * Jonctions), du refus qui dit ce qui manque pour jouer une mécanique, et des gestes comptés
 * sur leurs liens (règle C-17).
 */
export const frBuildings = {
  "organelle.plasmid.name": "Plasmide",
  "organelle.plasmid.role":
    "Le carnet des gènes : il vend les mutations et exprime les évolutions. Plus il est haut, moins une mutation coûte, et plus loin une évolution peut aller.",
  "organelle.reticulum.name": "Réticulum",
  "organelle.reticulum.role":
    "Le laboratoire : il mène la recherche militaire. Chaque niveau accélère les recherches.",
  "lexicon.reticulum":
    "Un réseau de membranes replié près du noyau, où la cellule assemble ses protéines.",
  "organelle.symbiosome.name": "Symbiosome",
  "organelle.symbiosome.role":
    "La maison du compagnon : il permet d’en apprivoiser un et de lui partager vos gènes. Chaque niveau rend plus fortes les cellules filles qu’il mène.",
  "organelle.junctions.name": "Jonctions",
  "organelle.junctions.role":
    "L’ambassade : elle permet de changer de bannière. Chaque niveau ajoute des dons par jour et renforce l’aide de vos alliés.",
  "lexicon.junctions":
    "De tout petits canaux qui relient deux cellules voisines, pour qu’elles partagent ce qu’elles ont.",
  "refusal.missing": "Il vous manque : {list}",
  "refusal.missingItem": "{o} {n}",
  "refusal.missingJoin": ", ",
  "building.houses": "On y trouve",
  "gesture.buildingHomeLink": "Fiche d’un organite : « On y trouve » touché",
  "gesture.missingBuildingLink": "Refus : organite manquant touché",
} as const;
