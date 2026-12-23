/**
 * English texts for the four buildings that came with ADR 0104 (Plasmid, Reticulum, Symbiosome,
 * Junctions), for the refusal that says what is missing to play a mechanic, and for the gestures
 * counted on their links (rule C-17).
 */
export const enBuildings = {
  "organelle.plasmid.name": "Plasmid",
  "organelle.plasmid.role":
    "The gene notebook: it opens your next rows of genes and expresses evolutions. The higher it is, the cheaper a row of genes, and the further an evolution can go.",
  "organelle.reticulum.name": "Reticulum",
  "organelle.reticulum.role":
    "The laboratory: it opens military research and daughter cell level research. Every level makes evolutions faster, and that research too.",
  "lexicon.reticulum":
    "A folded network of membranes near the nucleus, where the cell puts its proteins together.",
  "organelle.symbiosome.name": "Symbiosome",
  "organelle.symbiosome.role":
    "The heroes’ home: they live here from the start. Every level makes your attacks stronger, through the hero placed on attack, until your heroes reach their highest share of the army.",
  "building.heroesLink": "Your heroes and their chests",
  "organelle.junctions.name": "Junctions",
  "organelle.junctions.role":
    "The embassy: it lets you change banners. Every level adds donations per day and makes your allies’ help stronger.",
  "lexicon.junctions":
    "Tiny channels that link two neighbouring cells, so they can share what they have.",
  "refusal.missing": "You are missing: {list}",
  "refusal.missingItem": "{o} {n}",
  "refusal.missingJoin": ", ",
  "refusal.missingMoreOne": "and one more",
  "refusal.missingMore": "and {n} more",
  "building.arrivalOpen": "Open",
  "gesture.buildingHomeLink": "Organelle sheet: “Found here” tapped",
  "gesture.buildingToHome": "Organelle tapped: its page opened",
  "gesture.arrivalBand": "Arrival band tapped: the sheet opened",
  "gesture.missingBuildingLink": "Refusal: missing organelle tapped",
  "gesture.missingMoreLink": "Refusal: “and n more” tapped",
} as const;
