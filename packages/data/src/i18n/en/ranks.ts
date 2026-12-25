/**
 * English texts for daughter cell ranks (batch 3, ADR 0104, decision 6B): each rank opens with a
 * research at the Reticulum, once its organelles are high enough. Organelle names come from their
 * key (`{o}`), never written here (G-34).
 */
export const enRanks = {
  "ranks.title": "Daughter cell levels",
  "ranks.acquired": "Level reached: {n}",
  "ranks.next": "Level {n}",
  "ranks.opens": "Opens: {list}",
  "ranks.action": "Research level {n}",
  "ranks.running": "Researching level {n}",
  "ranks.all": "Every level is reached.",
  "ranks.path": "Level {n} daughter cells: research at the {o}",
  "ranks.pathRunning": "Level {n} daughter cells: research under way, {d}",
  "ranks.needDay": "Not before day {n}.",
  "ranks.needHunt": "Not before day {n} and a hunt won.",
  "ranks.needHuntOnly": "Not before a hunt is won.",
  "ranks.done": "Daughter cell level {n} reached",
  "ranks.doneText": "Its daughter cells join the list of births.",
} as const;
