/**
 * Textes français : ce qu'une lignée sortie des eaux lit sur la terre ferme, à la place des mots de
 * la mer (ADR 0115, décision 5), et le niveau de plus de chaque organite (décision 6). Les noms
 * et les textes des événements sont dans `map.ts`.
 */
export const frLand = {
  "land.state.anoxic": "Nuée de cendres\u00A0: votre production baisse",
  "land.state.weakened": "Affaibli par les cendres",
  "land.state.leviathanNear": "Un grand prédateur tient votre cellule à sa portée",
  "land.event.leviathan.struck": "Le grand prédateur a frappé votre cellule",
  "land.event.leviathan.repelled": "Vos défenses ont tenu face au grand prédateur",
  "land.reports.leviathan.won": "Frappe du grand prédateur repoussée",
  "land.reports.leviathan.lost": "Le grand prédateur a frappé votre cellule",
  "land.reports.beast.won": "Grand prédateur vaincu",
  "land.reports.beast.lost": "Le grand prédateur a repoussé vos cellules",
  "land.chest.kind.leviathan": "Coffre du grand prédateur",
  "land.label.blooming": "Prairie en fleur\u00A0: récolte +{n}\u00A0%",
  "land.battle.line.weakened": "Affaiblie par les cendres (−{p}\u00A0%)",
  "land.news.event.eruption": "Un volcan s’éveille\u00A0: {zone}",
  "land.news.event.bloom": "La prairie fleurit\u00A0: {zone}",
  "land.news.event.leviathan": "Un grand prédateur rôde\u00A0: {zone}",
  "land.news.event.anoxia": "Des cendres couvrent la zone\u00A0: {zone}",
  "landRank.offer":
    "Sur la terre ferme, chaque organite gagne un niveau de plus\u00A0: le niveau {n}.",
  "landRank.storage": "Au niveau {n}, votre réserve double\u00A0:",
  "landRank.needsLand":
    "Le niveau {n} s’ouvre sur la terre ferme\u00A0: sortez des eaux pour y monter.",
  "landRank.goApex": "Voir la course à l’APEX",
  "gesture.landRankLink": "Plus haut niveau sous la mer\u00A0: course à l’APEX touchée",
} as const;
