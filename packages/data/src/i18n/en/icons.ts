import type { frIcons } from "../fr/icons";

/** Textes anglais de G-60 partout. Mêmes clés que `fr/icons.ts`, vérifiées par le compilateur. */
export const enIcons = {
  "legend.levelUp": "Level up",
  "legend.build": "Construction",
  "legend.time": "Duration, or time left",
  "legend.clock": "Finishing time",
  "legend.queue": "Queued: the work waits its turn",
  "legend.remove": "Remove from the queue: only the last one, and its price comes back to you",
  "fact.duration": "Duration: {d}",
  "fact.doneAt": "Done around {at}",
  "fact.amount": "{what}: {n}",
  "slide.next.label": "Next step: {what}",
  "slide.withQueue": "{o}, {n} queued",
  "gesture.legendCell": "Cell: “?” legend opened",
} as const satisfies Record<keyof typeof frIcons, string>;
