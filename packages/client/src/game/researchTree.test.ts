import { DAY_MS, createPlayer, heroPercent, modifierPercent, newHeroes, travelMs } from "@o27/core";
import type { OwnedHero, PlayerState } from "@o27/core";
import { BALANCE, EVOLUTION_BRANCHES, EVOLUTION_IDS, HEROES } from "@o27/data";
import type { EvolutionId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { BRANCH_GLYPHS, BRANCH_TONES } from "./glyphsBranches";
import { EVOLUTION_GLYPHS } from "./glyphsEvolutions";
import {
  chosenNode,
  drillEffect,
  drillTree,
  evolutionBlockReason,
  evolutionEffect,
  evolutionSteps,
  evolutionTree,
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
    // Le Plasmide exprime les évolutions (ADR 0104).
    organelles: { ...base.organelles, nucleus: 3, plasmid: 3 },
  };
}

/** Le même joueur, le Noyau occupé à exprimer cette évolution. */
function expressing(state: PlayerState, evolution: EvolutionId): PlayerState {
  return { ...state, research: { evolution, toLevel: 1, endsAt: NOW + 60_000 } };
}

function linesOpen(): PlayerState {
  const base = player();
  const evolutions = { ...base.evolutions };
  for (const id of EVOLUTION_IDS) evolutions[id] = BALANCE.research.openLevel;
  return { ...base, organelles: { ...base.organelles, plasmid: 4 }, evolutions };
}

const nodes = (tree: Tree) => tree.branches.flatMap((branch) => branch.nodes);

describe("textes de l'arbre", () => {
  it("écrit un pourcentage signé dans la langue du joueur", () => {
    expect(signedPercent("fr", 4)).toBe("+4 %");
    expect(signedPercent("fr", -5)).toBe("−5 %");
    expect(signedPercent("en", -5)).toBe("−5%");
  });
});

describe("les évolutions de la cellule en arbre", () => {
  it("le Plasmide en tronc, une branche par famille, chaque évolution une seule fois", () => {
    const tree = evolutionTree(player(), "fr");
    expect(tree.trunk).toBe("Plasmide");
    expect(tree.branches.map((branch) => branch.id)).toEqual([...EVOLUTION_BRANCHES]);
    expect(
      nodes(tree)
        .map((node) => node.id)
        .sort(),
    ).toEqual([...EVOLUTION_IDS].sort());
    expect(treeHeight(tree)).toBe(5);
  });

  it("chaque branche a son icône gravée et sa teinte, près de son nom (ADR 0120)", () => {
    const tree = evolutionTree(player(), "fr");
    for (const id of EVOLUTION_BRANCHES) {
      const branch = tree.branches.find((b) => b.id === id);
      expect(branch?.glyph).toEqual({
        name: `branch-${id}`,
        layers: BRANCH_GLYPHS[id],
        tone: BRANCH_TONES[id],
      });
    }
  });

  it("chaque évolution a son propre dessin gravé, à la teinte de sa branche (choix 3A, ADR 0120)", () => {
    const tree = evolutionTree(player(), "fr");
    for (const branch of tree.branches) {
      for (const node of branch.nodes) {
        expect(node.glyph).toBeNull();
        expect(node.icon).toEqual({
          name: `evolution-${node.id}`,
          layers: EVOLUTION_GLYPHS[node.id],
          tone: branch.glyph?.tone,
        });
      }
    }
  });

  it("dans tous les mondes, aucune n'est dormante ni favorisée : chacune dit son niveau (RJ-03)", () => {
    for (let worldSeed = 0; worldSeed <= 40; worldSeed++) {
      for (const node of nodes(evolutionTree({ ...linesOpen(), worldSeed }, "fr"))) {
        expect(node.look).toBe("open");
        expect(node.tag).toBe(`3/${String(BALANCE.research.maxLevel)}`);
        expect(node.label).toBe(`${node.name}, niveau 3 sur ${String(BALANCE.research.maxLevel)}.`);
      }
    }
  });

  it("au départ, seule la première case de chaque branche est ouverte, les autres disent laquelle monter", () => {
    for (const branch of evolutionTree(player(), "fr").branches) {
      expect(branch.nodes.map((node) => node.look)).toEqual([
        "open",
        ...branch.nodes.slice(1).map(() => "blocked"),
      ]);
      branch.nodes.slice(1).forEach((node, index) => {
        const below = branch.nodes[index]?.name ?? "";
        expect(node.label).toContain(`Il vous manque\u00A0: ${below} 3`);
      });
    }
  });

  it("celle qui s'exprime a sa forme et son mot", () => {
    const running = expressing(player(), "shell");
    const node = nodes(evolutionTree(running, "fr")).find((n) => n.id === "shell");
    expect(node?.look).toBe("running");
    expect(node?.caption).toBe("S’exprime");
  });

  it("au-delà du niveau du Plasmide, le médaillon est éteint et dit pourquoi", () => {
    const state = player();
    const id: EvolutionId = "pursuit";
    const high = { ...state, evolutions: { ...state.evolutions, [id]: 3 } };
    const node = nodes(evolutionTree(high, "fr")).find((n) => n.id === id);
    expect(node?.look).toBe("blocked");
    expect(node?.label).toContain("Il vous manque\u00A0: Plasmide 4");
  });

  // L'effet dit la statistique toutes sources comptées par le moteur, avant et après le niveau
  // (T1-63) : ici, le Noyau 3 donne déjà +4 % en attaque et en défense, −4 % aux naissances et
  // aux trajets.
  it("au niveau 0, l'effet dit ce que donnera le premier niveau, sur ce qu'il y a déjà", () => {
    const state = player();
    expect(evolutionEffect(state, "fr", "shell")).toBe("Défense : +4 % → +6 %");
    expect(evolutionEffect(state, "fr", "frenzy")).toBe("Durée des naissances : −4 % → −5 %");
    expect(evolutionEffect(state, "en", "shell")).toBe("Defence: +4% → +6%");
  });

  it("celles que le monde 27 favorisait avant RJ-03 donnent leur effet ordinaire", () => {
    const state = player();
    expect(evolutionEffect(state, "fr", "venom")).toBe("Attaque : +4 % → +6 %");
    const grown = { ...state, evolutions: { ...state.evolutions, venom: 2, repair: 1 } };
    expect(evolutionEffect(grown, "fr", "venom")).toBe("Attaque : +8 % → +11 %");
    expect(evolutionEffect(grown, "fr", "repair")).toBe("Durée des chantiers : −5 % → −7 %");
  });

  it("au plus haut niveau, l'effet ne promet plus de suite", () => {
    const state = player();
    const top = { ...state, evolutions: { ...state.evolutions, venom: 20, shell: 20 } };
    expect(evolutionEffect(top, "fr", "venom")).toBe("Attaque : +147 %");
    expect(evolutionEffect(top, "fr", "shell")).toBe("Défense : +183 %");
  });

  it("celle que le monde 27 endormait avant RJ-03 dit ce qu'elle donnera", () => {
    expect(evolutionEffect(player(), "fr", "pursuit")).toBe(
      "Durée des trajets dans l’océan : −4 % → −5 %",
    );
  });
});

describe("le gain réel d'un niveau de recherche (T1-63)", () => {
  /** Au Noyau 20, Réparation rapide à ce niveau, sans autre réduction des chantiers. */
  function repaired(level: number): PlayerState {
    const state = player();
    return {
      ...state,
      organelles: { ...state.organelles, nucleus: BALANCE.research.maxLevel },
      evolutions: { ...state.evolutions, repair: level },
    };
  }

  it("au Noyau 20, Réparation rapide 13 → 14 raccourcit les chantiers, et la fiche le montre", () => {
    const at13 = repaired(13);
    const now = modifierPercent(at13, "buildTime");
    const next = modifierPercent(repaired(14), "buildTime");
    expect(next).toBeLessThan(now);
    expect(evolutionSteps(at13, "repair")).toEqual({ now, next, floor: false });
    expect(evolutionEffect(at13, "fr", "repair")).toBe(
      `Durée des chantiers\u00A0: ${signedPercent("fr", now)} → ${signedPercent("fr", next)}`,
    );
  });

  it("au plancher, le niveau suivant n'apporte rien : la fiche le dit, sans flèche", () => {
    const FLOOR = BALANCE.modifierFloorPercent;
    // Le Noyau poussé très haut met déjà les chantiers au plancher, avant comme après le niveau.
    const state = { ...repaired(10), organelles: { ...repaired(10).organelles, nucleus: 60 } };
    const after = { ...state, evolutions: { ...state.evolutions, repair: 11 } };
    expect(modifierPercent(state, "buildTime")).toBe(FLOOR);
    expect(modifierPercent(after, "buildTime")).toBe(FLOOR);
    expect(evolutionSteps(state, "repair")).toEqual({ now: FLOOR, next: null, floor: true });
    expect(evolutionEffect(state, "fr", "repair")).toBe("Durée des chantiers : −75 %");
  });
});

describe("le gain réel sur les trajets, la part du héros après le plancher (T1-64)", () => {
  const TOP = BALANCE.research.maxLevel;
  /** Noyau et Cils au rang 20, un Ichtyosaure en place, ces recherches. */
  function swimmer(owned: OwnedHero, levels: Partial<Record<EvolutionId, number>>): PlayerState {
    const state = player();
    return {
      ...state,
      organelles: { ...state.organelles, nucleus: TOP, cilia: TOP },
      evolutions: { ...state.evolutions, ...levels },
      heroes: {
        ...newHeroes(),
        owned: { "heros-ichtyosaure": owned },
        defense: "heros-ichtyosaure",
      },
    };
  }
  const grown: OwnedHero = { level: HEROES.maxLevel, stars: HEROES.maxStars, experience: 0 };

  it("Courant porteur raccourcit encore les trajets aux Cils 20 : la fiche montre le niveau suivant", () => {
    const state = swimmer(grown, { current: 12 });
    const after = swimmer(grown, { current: 13 });
    expect(modifierPercent(after, "travelTime")).toBeLessThan(modifierPercent(state, "travelTime"));
    expect(evolutionSteps(state, "current")).toEqual({
      now: modifierPercent(state, "heroSpeed"),
      next: modifierPercent(after, "heroSpeed"),
      floor: false,
    });
  });

  it("un héros au plancher de sa part : Courant porteur n'apporte plus rien, la fiche le dit", () => {
    const alone = swimmer(grown, { current: 12 });
    const owned = { ...alone.heroes.owned, "heros-basilosaurus": grown };
    const heroes = { ...alone.heroes, owned, offense: "heros-basilosaurus" as const };
    const state = { ...alone, heroes };
    expect(heroPercent(state, "travelTime")).toBeLessThan(HEROES.movementFloorPercent);
    const steps = evolutionSteps(state, "current");
    expect(steps.floor).toBe(true);
    expect(steps.next).toBeNull();
  });

  it("le plancher de la fiche suit la part du héros sur les trajets, niveau par niveau", () => {
    for (let level = 0; level < TOP; level++) {
      const state = swimmer(grown, { current: level });
      expect(heroPercent(state, "travelTime")).toBeGreaterThan(HEROES.movementFloorPercent);
      expect(evolutionSteps(state, "current").floor, `Courant porteur ${String(level)}`).toBe(
        false,
      );
    }
  });

  it("sans héros de mouvement, Courant porteur renforce le héros à venir : pas de plancher", () => {
    const state = { ...swimmer(grown, { current: 12 }), heroes: newHeroes() };
    expect(evolutionSteps(state, "current").floor).toBe(false);
  });

  it("Nage rapide : pas de plancher tant que le trajet raccourcit", () => {
    const base = swimmer({ level: 1, stars: 0, experience: 0 }, { pursuit: 13 });
    const organelles = { ...base.organelles, nucleus: 14, plasmid: 14, cilia: 10 };
    const state = { ...base, organelles };
    const after = { ...state, evolutions: { ...state.evolutions, pursuit: 14 } };
    expect(travelMs(after, 3_600_000)).toBeLessThan(travelMs(state, 3_600_000));
    const { now, next, floor } = evolutionSteps(state, "pursuit");
    expect(floor).toBe(false);
    expect(next).toBeLessThan(now);
    expect(evolutionEffect(state, "fr", "pursuit")).toMatch(/−\d+,\d % → −\d+,\d %$/);
  });

  it("Nage rapide passé le plancher, le héros en place : la fiche dit le plancher, sans flèche", () => {
    const state = swimmer(grown, { pursuit: 12, current: 12 });
    const now = modifierPercent(state, "travelTime");
    expect(now).toBeLessThan(BALANCE.modifierFloorPercent);
    expect(evolutionSteps(state, "pursuit")).toEqual({ now, next: null, floor: true });
  });
});

describe("le médaillon choisi au départ", () => {
  it("celui qui s'exprime passe avant tout", () => {
    const running = expressing(player(), "reserve");
    expect(chosenNode(evolutionTree(running, "fr"), null)?.id).toBe("reserve");
  });

  it("sinon le premier que l'on peut exprimer", () => {
    const tree = evolutionTree(player(), "fr");
    expect(chosenNode(tree, null)?.look).toBe("open");
  });

  it("celui que le joueur a touché reste choisi ; un inconnu ramène au départ", () => {
    const tree = evolutionTree(player(), "fr");
    const last = nodes(tree).at(-1);
    expect(chosenNode(tree, last?.id ?? null)).toBe(last);
    expect(chosenNode(tree, "nothing")).toBe(chosenNode(tree, null));
  });

  it("un arbre vide : rien à montrer", () => {
    expect(chosenNode({ trunk: "", branches: [] }, null)).toBeNull();
  });
});

describe("la recherche militaire en arbre", () => {
  it("le Réticulum en tronc, une seule branche, les niveaux lisibles", () => {
    const state = { ...player(), drills: { fury: 2, guard: 0, survival: 0, haste: 0 } };
    const tree = drillTree(state, "fr");
    expect(tree.trunk).toMatch(/^Réticulum/);
    expect(tree.branches).toHaveLength(1);
    const fury = nodes(tree).find((n) => n.id === "fury");
    expect(fury?.tag).toBe(`2/${String(BALANCE.drills.maxLevel)}`);
    expect(fury?.testId).toBe("drill-fury");
    expect(drillEffect(state, "fr", "fury")).toBe("Attaque : +4 % → +6 %");
    expect(drillEffect(state, "fr", "guard")).toBe("Défense : +3 %");
    expect(drillEffect(state, "fr", "survival")).toBe("Pertes au combat : −5 %");
  });

  it("garde un dessin par pouvoir, sans icône ni teinte de branche (ADR 0120 : l’arbre des évolutions seul)", () => {
    const tree = drillTree(player(), "fr");
    expect(tree.branches[0]?.glyph).toBeUndefined();
    expect(nodes(tree).map((node) => node.glyph)).toEqual(["attack", "shield", "heart", "speed"]);
    for (const node of nodes(tree)) expect(node.icon).toBeNull();
  });

  it("au plus haut niveau, on ne promet plus de suite", () => {
    const max = BALANCE.drills.maxLevel;
    const state = { ...player(), drills: { fury: max, guard: 0, survival: 0, haste: 0 } };
    expect(nodes(drillTree(state, "fr")).find((n) => n.id === "fury")?.look).toBe("maxed");
    expect(drillEffect(state, "fr", "fury")).toBe("Attaque : +16 %");
  });
});

describe("ce qui empêche d'exprimer une évolution", () => {
  it("sous le Plasmide, aucune ne dit rien : la saison n'en endort plus (RJ-03)", () => {
    const state = linesOpen();
    for (const id of EVOLUTION_IDS) expect(evolutionBlockReason(state, "fr", id)).toBeNull();
  });

  it("au-delà du Plasmide : le refus dit le niveau de Plasmide qu'il faut (ADR 0104)", () => {
    const state = player();
    const awake: EvolutionId = "pursuit";
    const high = { ...state, evolutions: { ...state.evolutions, [awake]: 3 } };
    expect(evolutionBlockReason(high, "fr", awake)).toBe("Il vous manque\u00A0: Plasmide 4");
  });
});
