import type { frTree } from "../fr/tree";

/** English texts: research drawn as a tree (a trunk, branches, one medallion per research). */
export const enTree = {
  "tree.level": "{n}/{m}",
  "tree.node": "{name}, level {n} of {m}.",
  "tree.node.state": "{name}, level {n} of {m}. {state}.",
  "tree.caption.running": "Expressing",
  "tree.state.running": "Being expressed now",
  "tree.state.maxed": "Highest level reached",
  "tree.state.floor": "Floor reached: the next level adds nothing more",
  "action.boostShort": "Speed up",
  "tree.boost": "Speed up by {t} · {n} in stock",
  "tree.percent.up": "+{n}%",
  "tree.percent.down": "−{n}%",
  "tree.effect.now": "{stat}: {v}",
  "tree.effect.next": "{stat}: {now} → {next}",
  "tree.gene.family": "Family: {name}",
  "tree.family.lineage": "Lineage: {text}",
  "tree.family.lineageOpen": "Lineage open: {text}",
} as const satisfies Record<keyof typeof frTree, string>;
