/**
 * Textes français : les 27 chemins, la fourche du souffle (spécification du 2026-12-06). Les
 * noms simples d’abord ; les vrais termes de la biologie sont dans `science.ts`. Aucun chiffre :
 * ils entrent par les paramètres, remplis depuis `BALANCE.paths`.
 */
export const frPaths = {
  "fork.breath.name": "Respirer",
  "path.photosynthesis.name": "Lumière",
  "path.chemosynthesis.name": "Soufre",
  "path.fermentation.name": "Sans air",
  "path.photosynthesis.effect":
    "Sucre produit : +{percent} % dans les abysses, et +{perZone} % de plus à chaque zone vers la surface.",
  "path.chemosynthesis.effect":
    "Sucre produit : +{percent} % dans les abysses, et {perZone} % de moins à chaque zone vers la surface.",
  "path.fermentation.effect":
    "Sucre produit : +{percent} % partout. Ne perd rien sans air : ni zone anoxique, ni crise anoxique.",
  "path.photosynthesis.beats": "L’oxygène de la lumière empoisonne ceux qui vivent sans air.",
  "path.fermentation.beats": "Sans air, le soufre ne se brûle plus.",
  "path.chemosynthesis.beats": "Le soufre éteint la lumière.",

  "troop.diatom.name": "Verrière",
  "troop.diatom.role": "Branche Lumière. Une coque de verre : elle défend bien et porte un peu.",
  "troop.beggiatoa.name": "Filament",
  "troop.beggiatoa.role": "Branche Soufre. Un long filament : il frappe fort.",
  "troop.metopus.name": "Cilié des vases",
  "troop.metopus.role": "Branche Sans air. Régulier : il frappe et défend à parts égales.",
} as const;
