/**
 * English texts for the four buildings that came with ADR 0104 (Plasmid, Reticulum, Symbiosome,
 * Junctions), for the refusal that says what is missing to play a mechanic, and for the gestures
 * counted on their links (rule C-17).
 */
export const enBuildings = {
  "organelle.plasmid.name": "Plasmid",
  "organelle.plasmid.role": "Opens your genes and your evolutions.",
  "organelle.reticulum.name": "Reticulum",
  "organelle.reticulum.role": "Opens stronger daughter cells.",
  "lexicon.reticulum":
    "A folded network of membranes near the nucleus, where the cell puts its proteins together.",
  "organelle.symbiosome.name": "Symbiosome",
  "organelle.symbiosome.role": "Houses your heroes and makes your attacks stronger.",
  "organelle.junctions.name": "Junctions",
  "organelle.junctions.role": "Makes your allies’ help stronger.",
  "lexicon.junctions":
    "Tiny channels that link two neighbouring cells, so they can share what they have.",
  "refusal.missing": "You are missing: {list}",
  "refusal.missingItem": "{o} {n}",
  "refusal.missingJoin": ", ",
  "refusal.missingMoreOne": "and one more",
  "refusal.missingMore": "and {n} more",
  "level.top": "Maximum level",
  "level.toward": "To level {n}",
  "level.nucleusFirst": "{o} {n} first",
  "level.landFirst": "Dry land first",
  "legend.closed": "Closed: what opens it is written beside it",
  "gesture.buildingHomeLink": "Organelle sheet: “Found here” tapped",
  "gesture.buildingToHome": "Organelle tapped: its page opened",
  "gesture.arrivalBand": "Arrival band tapped: the sheet opened",
  "gesture.levelFromPage": "Organelle upgraded from its page, in one tap",
  "gesture.missingBuildingLink": "Refusal: missing organelle tapped",
  "gesture.missingMoreLink": "Refusal: “and n more” tapped",
} as const;
