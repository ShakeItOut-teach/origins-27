import type { frTree } from "../fr/tree";

/** English texts: research drawn as a tree (a trunk, branches, one medallion per research). */
export const enTree = {
  "tree.level": "{n}/{m}",
  "tree.node": "{name}, level {n} of {m}.",
  "tree.node.state": "{name}, level {n} of {m}. {state}.",
  "tree.caption.running": "Expressing",
  "tree.state.running": "Being expressed now",
  "tree.state.notBuilt": "You need a Nucleus first",
  "tree.state.maxed": "Highest level reached",
  "tree.boost": "Speed up by {t} · {n} in stock",
  "tree.percent.up": "+{n}%",
  "tree.percent.down": "−{n}%",
  "tree.effect.now": "{stat}: {v}",
  "tree.effect.next": "{stat}: {now} → {next}",
  "tree.genes.count": "{n}/{m}",
  "tree.genes.countLabel": "{family}: {n} genes of {m}",
  "tree.gene.owned": "{name}. You carry this gene.",
  "tree.gene.missing": "{name}. Not carried yet.",
  "tree.gene.tag": "Carried",
  "tree.gene.ownedText": "You carry this gene.",
  "tree.gene.missingText": "Not yet: a mutation may bring it to you.",
  "tree.gene.family": "Family: {name}",
  "tree.family.troop": "{n} genes unlock: {troop}.",
  "tree.family.lineage": "Lineage: {text}",
  "tree.family.lineageOpen": "Lineage open: {text}",
} as const satisfies Record<keyof typeof frTree, string>;
