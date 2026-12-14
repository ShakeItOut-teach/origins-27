/**
 * English texts for daughter cell ranks (batch 3, ADR 0104, decision 6B): each rank opens with a
 * research at the Reticulum, once its organelles are high enough. Organelle names come from their
 * key (`{o}`), never written here (G-34).
 */
export const enRanks = {
  "ranks.title": "Daughter cell ranks",
  "ranks.acquired": "Rank reached: {n}",
  "ranks.next": "Rank {n}",
  "ranks.opens": "Opens: {list}",
  "ranks.action": "Research rank {n}",
  "ranks.running": "Researching rank {n}",
  "ranks.all": "Every rank is reached.",
  "ranks.path": "Rank {n}: research at the {o}",
  "ranks.pathRunning": "Rank {n}: research under way, {d}",
  "ranks.done": "Rank {n} reached",
  "ranks.doneText": "Its daughter cells join the list of births.",
  "gesture.rankPathLink": "Daughter cells: next rank path tapped",
} as const;
