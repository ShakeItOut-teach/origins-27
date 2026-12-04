import { DAY_MS, createPlayer, seasonDraw } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, EVOLUTION_BRANCHES, EVOLUTION_IDS, GENE_FAMILIES } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  chosenNode,
  drillEffect,
  drillTree,
  evolutionBlockReason,
  evolutionEffect,
  evolutionTree,
  fillText,
  geneTree,
  signedPercent,
  treeHeight,
} from "./researchTree";
import type { Tree } from "./researchTree";

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 12 * DAY_MS;

/** Un joueur du palier 8, Noyau au niveau 3. */
function player(): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  return {
    ...base,
    tier: 8,
    organelles: { ...base.organelles, nucleus: 3 },
  };
}

const nodes = (tree: Tree) => tree.branches.flatMap((branch) => branch.nodes);

describe("textes de l'arbre", () => {
  it("remplit les trous nommés, même répétés", () => {
    expect(fillText("{n}/{m} · {n}", { n: 2, m: 10 })).toBe("2/10 · 2");
  });

  it("écrit un pourcentage signé dans la langue du joueur", () => {
    expect(signedPercent("fr", 4)).toBe("+4 %");
    expect(signedPercent("fr", -5)).toBe("−5 %");
    expect(signedPercent("en", -5)).toBe("−5%");
  });
});

describe("les évolutions de la cellule en arbre", () => {
  it("le Noyau en tronc, une branche par famille, chaque évolution une seule fois", () => {
    const tree = evolutionTree(player(), "fr");
    expect(tree.trunk).toBe("Noyau");
    expect(tree.branches.map((branch) => branch.id)).toEqual([...EVOLUTION_BRANCHES]);
    expect(
      nodes(tree)
        .map((node) => node.id)
        .sort(),
    ).toEqual([...EVOLUTION_IDS].sort());
    expect(treeHeight(tree)).toBe(4);
  });

  it("une dormante porte le mot « Dormante » sur son étiquette, lu aussi à voix haute", () => {
    const state = player();
    const [asleep] = seasonDraw(state.worldSeed).dormant;
    const node = nodes(evolutionTree(state, "fr")).find((n) => n.id === asleep);
    expect(node?.look).toBe("dormant");
    expect(node?.tag).toBe("Dormante");
    expect(node?.caption).toBeNull();
    expect(node?.label).toContain("Dormante cette saison");
  });

  it("une favorisée le dit au lecteur d'écran, et son niveau se lit « n/max »", () => {
    const state = player();
    const [lucky] = seasonDraw(state.worldSeed).favoured;
    const node = nodes(evolutionTree(state, "fr")).find((n) => n.id === lucky);
    expect(node?.favoured).toBe(true);
    expect(node?.tag).toBe(`0/${String(BALANCE.research.maxLevel)}`);
    expect(node?.label).toContain("Favorisée cette saison");
  });

  it("celle qui s'exprime a sa forme et son mot", () => {
    const state = player();
    const id = nodes(evolutionTree(state, "fr")).find((n) => n.look === "open")?.id;
    const running = {
      ...state,
      research: { evolution: id, toLevel: 1, endsAt: NOW + 60_000 },
    } as PlayerState;
    const node = nodes(evolutionTree(running, "fr")).find((n) => n.id === id);
    expect(node?.look).toBe("running");
    expect(node?.caption).toBe("S’exprime");
  });

  it("au-delà du niveau du Noyau, le médaillon est éteint et dit pourquoi", () => {
    const state = player();
    const id = EVOLUTION_IDS.find((e) => !seasonDraw(state.worldSeed).dormant.includes(e));
    if (id === undefined) throw new Error("aucune évolution éveillée");
    const high = { ...state, evolutions: { ...state.evolutions, [id]: 3 } };
    const node = nodes(evolutionTree(high, "fr")).find((n) => n.id === id);
    expect(node?.look).toBe("blocked");
    expect(node?.label).toContain("Noyau de niveau 4 requis");
  });

  it("l'effet par niveau est plus fort pour une favorisée", () => {
    const state = player();
    const [lucky] = seasonDraw(state.worldSeed).favoured;
    if (lucky === undefined) throw new Error("aucune favorisée");
    const data = BALANCE.evolutions[lucky];
    const percent = Math.trunc((data.percentPerLevel * BALANCE.research.favouredPercent) / 100);
    expect(evolutionEffect(state, "fr", lucky)).toContain(signedPercent("fr", percent));
  });
});

describe("le médaillon choisi au départ", () => {
  it("celui qui s'exprime passe avant tout", () => {
    const state = player();
    const open = nodes(evolutionTree(state, "fr")).filter((n) => n.look === "open");
    const id = open[1]?.id;
    const running = {
      ...state,
      research: { evolution: id, toLevel: 1, endsAt: NOW + 60_000 },
    } as PlayerState;
    expect(chosenNode(evolutionTree(running, "fr"), null)?.id).toBe(id);
  });

  it("sinon le premier que l'on peut exprimer, pas une dormante", () => {
    const tree = evolutionTree(player(), "fr");
    expect(chosenNode(tree, null)?.look).toBe("open");
  });

  it("celui que le joueur a touché reste choisi ; un inconnu ramène au départ", () => {
    const tree = evolutionTree(player(), "fr");
    const last = nodes(tree).at(-1);
    expect(chosenNode(tree, last?.id ?? null)).toBe(last);
    expect(chosenNode(tree, "nothing")).toBe(chosenNode(tree, null));
  });

  it("un arbre vide : rien à montrer", () => {
    expect(chosenNode({ trunk: "", branches: [] }, null)).toBeNull();
  });
});

describe("la recherche militaire en arbre", () => {
  it("la Pouponnière en tronc, une seule branche, les niveaux lisibles", () => {
    const state = { ...player(), drills: { fury: 2, guard: 0, survival: 0, haste: 0 } };
    const tree = drillTree(state, "fr");
    expect(tree.branches).toHaveLength(1);
    const fury = nodes(tree).find((n) => n.id === "fury");
    expect(fury?.tag).toBe(`2/${String(BALANCE.drills.maxLevel)}`);
    expect(fury?.testId).toBe("drill-fury");
    expect(drillEffect(state, "fr", "fury")).toContain("→");
    expect(drillEffect(state, "fr", "guard")).not.toContain("→");
  });

  it("au plus haut niveau, on ne promet plus de suite", () => {
    const max = BALANCE.drills.maxLevel;
    const state = { ...player(), drills: { fury: max, guard: 0, survival: 0, haste: 0 } };
    expect(nodes(drillTree(state, "fr")).find((n) => n.id === "fury")?.look).toBe("maxed");
    expect(drillEffect(state, "fr", "fury")).not.toContain("→");
  });
});

describe("les gènes en arbre", () => {
  it("avant les familles : seulement les gènes portés ; aucun, pas de branche", () => {
    const state = player();
    expect(geneTree({ ...state, mutations: [] }, "fr", false).branches).toEqual([]);
    const tree = geneTree({ ...state, mutations: ["thrift"] }, "fr", false);
    expect(nodes(tree).map((n) => n.id)).toEqual(["thrift"]);
    expect(nodes(tree)[0]?.look).toBe("owned");
  });

  it("avec les familles : une branche par famille, porté ou manquant, et le compte", () => {
    const state = { ...player(), mutations: ["thrift", "fastMetabolism"] } as PlayerState;
    const tree = geneTree(state, "fr", true);
    expect(tree.branches.map((b) => b.id)).toEqual([...GENE_FAMILIES]);
    const metabolism = tree.branches.find((b) => b.id === "metabolism");
    expect(metabolism?.count).toBe(`2/${String(BALANCE.genes.lineageGenes)}`);
    expect(metabolism?.nodes.filter((n) => n.look === "owned")).toHaveLength(2);
    expect(chosenNode(tree, null)?.look).toBe("owned");
  });
});

describe("ce qui empêche d'exprimer une évolution", () => {
  it("une dormante le dit, une éveillée sous le Noyau ne dit rien", () => {
    const state = player();
    const draw = seasonDraw(state.worldSeed);
    const [asleep] = draw.dormant;
    const awake = EVOLUTION_IDS.find((id) => !draw.dormant.includes(id));
    if (asleep === undefined || awake === undefined) throw new Error("tirage vide");
    expect(evolutionBlockReason(state, "fr", asleep)).toBe("Dormante cette saison");
    expect(evolutionBlockReason(state, "fr", awake)).toBeNull();
  });

  it("au-delà du Noyau : le niveau de Noyau qu'il faut", () => {
    const state = player();
    const awake = EVOLUTION_IDS.find((id) => !seasonDraw(state.worldSeed).dormant.includes(id));
    if (awake === undefined) throw new Error("tirage vide");
    const high = { ...state, evolutions: { ...state.evolutions, [awake]: 3 } };
    expect(evolutionBlockReason(high, "fr", awake)).toBe("Noyau de niveau 4 requis");
  });
});
