import type { frIcons } from "../fr/icons";

/** Textes anglais de G-60 partout. Mêmes clés que `fr/icons.ts`, vérifiées par le compilateur. */
export const enIcons = {
  "legend.levelUp": "Level up",
  "legend.build": "Construction",
  "legend.time": "Duration, or time left",
  "legend.clock": "Finishing time",
  "legend.queue": "Queued: the work waits its turn",
  "legend.boost": "Speed-ups: each one shortens a wait",
  "legend.depth": "Depth",
  "legend.route": "Distance to your cell, in cells",
  "legend.ready": "Possible now: you can build or upgrade it",
  "legend.remove": "Remove from the queue: only the last one, and its price comes back to you",
  "fact.duration": "Duration: {d}",
  "fact.doneAt": "Done around {at}",
  "fact.amount": "{what}: {n}",
  "fact.depth": "Depth: {n} m",
  "fact.endsIn": "Ends in {d}",
  "fact.level": "Level {n}",
  "fact.building": "Under construction, {d} left",
  "boost.voice": "{what}, {n} in stock",
  "slide.next.label": "Next step: {what}",
  "slide.withQueue": "{o}, {n} queued",
  "gesture.legendSheet": "Organelle card: “?” legend opened",
  "gesture.legendEvents": "Events: “?” legend opened",
  "gesture.legendDrills": "Powers: “?” legend opened",
  "gesture.legendCell": "Cell: “?” legend opened",
} as const satisfies Record<keyof typeof frIcons, string>;
