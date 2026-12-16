/**
 * Textes anglais : ce qu’une lignée sortie des eaux lit sur la terre ferme, à la place des mots de
 * la mer (ADR 0115, décision 5), et le niveau de plus de chaque organite (décision 6). Les noms
 * et les textes des événements sont dans `map.ts`.
 */
export const enLand = {
  "land.state.anoxic": "Ash cloud: your production is down",
  "land.state.weakened": "Weakened by the ash",
  "land.state.leviathanNear": "A great predator has your cell within reach",
  "land.event.leviathan.struck": "The great predator struck your cell",
  "land.event.leviathan.repelled": "Your defences held against the great predator",
  "land.reports.leviathan.won": "Great predator strike repelled",
  "land.reports.leviathan.lost": "The great predator struck your cell",
  "land.reports.beast.won": "Great predator defeated",
  "land.reports.beast.lost": "The great predator drove your cells back",
  "land.chest.kind.leviathan": "Great predator chest",
  "land.label.blooming": "Meadow in bloom: harvest +{n}%",
  "land.battle.line.weakened": "Weakened by ash (−{p}%)",
  "land.news.event.eruption": "A volcano wakes: {zone}",
  "land.news.event.bloom": "The meadow blooms: {zone}",
  "land.news.event.leviathan": "A great predator prowls: {zone}",
  "land.news.event.anoxia": "Ash covers the area: {zone}",
  "landRank.offer": "On dry land, every organelle gains one more level: level {n}.",
  "landRank.storage": "At level {n}, your reserve doubles:",
  "landRank.needsLand": "Level {n} opens on dry land: leave the water to reach it.",
  "landRank.goApex": "See the race to the APEX",
  "gesture.landRankLink": "Top level under the sea: race to the APEX tapped",
} as const;
