import { MICRO, ZONE_COUNT, apexOffer, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, EVOLUTION_IDS, GESTURES, MAX_RELEASED_TIER, ORGANELLE_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  ALLIANCE_PARTS,
  BADGE_MAX,
  TABS,
  badgeNumber,
  addWaiting,
  HOMES,
  barTab,
  isHome,
  isInner,
  doorsByTab,
  doorsOf,
  gestureName,
  isAlliancePart,
  moveTo,
  onSlide,
  placeIn,
  readsFeeds,
  readsReports,
  rubricsWaiting,
  waitingLabel,
  rubricGesture,
  rubricsOf,
  settlePlace,
  tabGesture,
  tabOfRubric,
  tabsOf,
  tabsWaiting,
} from "./tabs";
import type { Rubric, Tab } from "./tabs";

const at = (tier: number, inAlliance = true) => ({ tier, inAlliance });

describe("le jeu par cinq onglets (ADR 0134) : chaque onglet arrive avec sa mécanique", () => {
  it("au tout début, la lame et les dix coffres d'arrivée ; l'équipe en tête des héros, sans porte dans Plus (ADR 0139)", () => {
    expect(tabsOf(at(0))).toEqual(["cell", "heroes"]);
    expect(rubricsOf("heroes", at(0))).toEqual(["chests", "collection"]);
    expect(doorsByTab(at(0))).toEqual([]);
    expect(tabsOf(at(1))).toEqual(["cell", "heroes"]);
    expect(rubricsOf("cell", at(1))).toEqual([]);
  });

  it("le premier choix de gènes ouvre la grille des gènes, derrière sa porte dans Plus (ADR 0112, ADR 0138)", () => {
    expect(tabsOf(at(2))).toEqual(["cell", "heroes", "more"]);
    expect(rubricsOf("cell", at(2))).toEqual(["slide", "genes"]);
    expect(rubricsOf("more", at(2))).toEqual(["hub"]);
    expect(doorsByTab(at(2))).toEqual([{ title: "tab.cell", rubrics: ["genes"] }]);
  });

  it("la carte arrive au palier 3, le stock rejoint les héros au palier 4", () => {
    expect(tabsOf(at(3))).toEqual(["cell", "map", "heroes", "more"]);
    expect(rubricsOf("map", at(3))).toEqual(["chart"]);
    expect(tabsOf(at(4))).toEqual(["cell", "map", "heroes", "more"]);
    expect(rubricsOf("heroes", at(4))).toEqual(["chests", "collection", "stock"]);
  });

  it("les rivaux arrivent au palier 5 : leur liste sur la carte, leurs récits et la défense", () => {
    expect(rubricsOf("map", at(5))).toEqual(["chart", "rivals"]);
    expect(rubricsOf("stories", at(5))).toEqual(["reports", "defense"]);
    expect(rubricsOf("stories", at(4))).toEqual([]);
  });

  it("les évolutions et les cellules filles restent de la Cellule ; le compagnon de Héros", () => {
    expect(rubricsOf("cell", at(8))).toEqual(["slide", "cell", "troops", "genes"]);
    expect(rubricsOf("heroes", at(8))).toEqual(["chests", "collection", "companion", "stock"]);
  });

  it("Plus s'ouvre sur ses portes, puis s'allonge, l'alliance au bout", () => {
    expect(rubricsOf("more", at(7))).toEqual(["hub", "power", "contest"]);
    expect(rubricsOf("more", at(12, false))).toEqual([
      "hub",
      "power",
      "gazette",
      "species",
      "apex",
      "museum",
      "contest",
    ]);
    expect(rubricsOf("more", at(12, false))).not.toContain("news");
    expect(rubricsOf("more", at(9))).toEqual([
      "hub",
      "power",
      "gazette",
      "contest",
      ...ALLIANCE_PARTS,
    ]);
  });

  it("au dernier palier, les cinq onglets, dans l'ordre de la barre", () => {
    expect(tabsOf(at(MAX_RELEASED_TIER))).toEqual([...TABS]);
  });

  it("à aucun palier, un onglet n'est vide (sauf la cellule, dont la lame est la page)", () => {
    for (let tier = 0; tier <= MAX_RELEASED_TIER; tier++) {
      for (const tab of tabsOf(at(tier))) {
        if (tab !== "cell") expect(rubricsOf(tab, at(tier)).length).toBeGreaterThan(0);
      }
    }
  });

  it("rien n'est perdu : chaque rubrique des sept onglets d'avant a sa place", () => {
    const before: readonly Rubric[] = [
      ...["chart", "events", "calendar", "cell", "troops", "genes", "companion"],
      ...["chests", "stock", "contest", "rivals", "defense", "reports"],
      ...["power", "gazette", "species", "apex", "museum", ...ALLIANCE_PARTS],
    ] as Rubric[];
    const now = TABS.flatMap((tab) => rubricsOf(tab, at(MAX_RELEASED_TIER)));
    for (const rubric of before) expect(now).toContain(rubric);
    // Une rubrique n'est jamais à deux endroits : une action, un seul endroit.
    expect(new Set(now).size).toBe(now.length);
  });

  it("chaque onglet s'ouvre sur une seule page ; toute autre rubrique a sa porte dans Plus, sauf une page intérieure (ADR 0138, ADR 0139)", () => {
    const top = at(MAX_RELEASED_TIER);
    const doors = doorsByTab(top).flatMap((group) => group.rubrics);
    const pages = TABS.flatMap((tab) => rubricsOf(tab, top));
    for (const rubric of pages) {
      expect(doors.includes(rubric), rubric).toBe(!isHome(rubric) && !isInner(rubric));
    }
    expect(new Set(doors).size).toBe(doors.length);
    expect(doorsByTab(top).map((group) => group.title)).toEqual([
      "tab.cell",
      "tab.map",
      "tab.heroes",
      "tab.stories",
      "doors.season",
      "rub.alliance",
    ]);
    expect(doorsByTab(at(MAX_RELEASED_TIER, false)).at(-1)?.title).toBe("doors.season");
    expect(isAlliancePart("chat")).toBe(true);
    expect(isAlliancePart("power")).toBe(false);
    expect(isAlliancePart(null)).toBe(false);
  });

  it("une page ouverte par une porte allume Plus, où elle se trouve ; sa page garde son onglet", () => {
    expect(barTab({ tab: "map", rubric: "rivals" })).toBe("more");
    expect(barTab({ tab: "map", rubric: "chart" })).toBe("map");
    expect(barTab({ tab: "cell", rubric: null })).toBe("cell");
    expect(barTab({ tab: "more", rubric: "hub" })).toBe("more");
    // L'onglet Héros s'ouvre sur l'équipe, les coffres et les quêtes du jour ; la collection
    // s'ouvre depuis l'équipe et garde l'onglet Héros allumé (ADR 0139).
    expect(HOMES.heroes).toBe("chests");
    expect(barTab({ tab: "heroes", rubric: "chests" })).toBe("heroes");
    expect(barTab({ tab: "heroes", rubric: "collection" })).toBe("heroes");
    expect(barTab({ tab: "heroes", rubric: "stock" })).toBe("more");
    expect(tabOfRubric("rivals")).toBe("map");
    expect(tabOfRubric("genes")).toBe("cell");
    expect(tabOfRubric("chat")).toBe("more");
    expect(tabOfRubric("stock")).toBe("heroes");
  });
});

describe("la place montrée suit ce qui existe", () => {
  it("un onglet pas encore ouvert ramène à la cellule ; une porte fermée, aux portes de Plus", () => {
    expect(settlePlace({ tab: "more", rubric: "chat" }, at(5))).toEqual({
      tab: "more",
      rubric: "hub",
    });
    expect(settlePlace({ tab: "map", rubric: "rivals" }, at(2))).toEqual({
      tab: "cell",
      rubric: "slide",
    });
    expect(settlePlace({ tab: "map", rubric: "chart" }, at(1))).toEqual({
      tab: "cell",
      rubric: null,
    });
  });

  it("une rubrique absente laisse place à la première de l'onglet", () => {
    expect(settlePlace({ tab: "heroes", rubric: "companion" }, at(4))).toEqual({
      tab: "heroes",
      rubric: "chests",
    });
  });

  it("revenir dans un onglet rouvre la rubrique qu'on y lisait", () => {
    expect(placeIn("stories", { stories: "defense" }, at(9))).toEqual({
      tab: "stories",
      rubric: "defense",
    });
    expect(placeIn("stories", {}, at(9))).toEqual({ tab: "stories", rubric: "reports" });
  });

  it("la lame est sous les yeux sur la cellule, et seulement là", () => {
    expect(onSlide({ tab: "cell", rubric: null })).toBe(true);
    expect(onSlide({ tab: "cell", rubric: "slide" })).toBe(true);
    expect(onSlide({ tab: "cell", rubric: "genes" })).toBe(false);
    expect(onSlide({ tab: "map", rubric: "chart" })).toBe(false);
  });
});

describe("chaque onglet et chaque rubrique ouverts sont comptés (règle C-17)", () => {
  it("leurs gestes sont tous dans la liste que le serveur accepte ; la lame et les portes n'en ont pas", () => {
    for (const tab of TABS) {
      expect(GESTURES).toContain(tabGesture(tab));
      for (const rubric of rubricsOf(tab, at(MAX_RELEASED_TIER))) {
        const gesture = rubricGesture(rubric);
        if (rubric === "slide" || rubric === "hub") expect(gesture).toBeNull();
        else expect(GESTURES).toContain(gesture);
      }
    }
  });

  it("les onglets gardent les gestes de ceux qu'ils prolongent ; les anciens gardent leur nom", () => {
    const names: Record<Tab, string> = {
      cell: "tabCell",
      map: "tabMap",
      heroes: "tabQuests",
      stories: "tabRivals",
      more: "tabRanking",
    };
    for (const tab of TABS) {
      expect(tabGesture(tab)).toBe(names[tab]);
      expect(gestureName(names[tab])).toBe(`tab.${tab}`);
    }
    expect(gestureName("tabEvolve")).toBe("tab.evolve");
    expect(gestureName("tabAlliance")).toBe("tab.alliance");
  });
});

describe("les pastilles d'attente", () => {
  it("additionnent ce qui attend, et l'alerte passe avant la récompense", () => {
    expect(addWaiting({ count: 2, tone: "reward" }, { count: 1, tone: "alert" })).toEqual({
      count: 3,
      tone: "alert",
    });
    expect(addWaiting(undefined, { count: 0, tone: "alert" })).toBeUndefined();
    expect(addWaiting({ count: 1, tone: "reward" }, undefined)).toEqual({
      count: 1,
      tone: "reward",
    });
  });
});

describe("la pastille d'un onglet", () => {
  it("une page d'arrivée compte pour son onglet, une porte pour Plus ; le reste est ignoré", () => {
    expect(
      tabsWaiting(
        {
          chests: { count: 2, tone: "reward" },
          stock: { count: 1, tone: "alert" },
          reports: { count: 3, tone: "alert" },
        },
        at(4),
      ),
    ).toEqual({ heroes: { count: 2, tone: "reward" }, more: { count: 1, tone: "alert" } });
  });

  it("une page intérieure (la collection) compte pour son onglet, pas pour Plus où elle n'a pas de porte", () => {
    const waiting = tabsWaiting(
      { collection: { count: 1, tone: "reward" } },
      at(MAX_RELEASED_TIER),
    );
    expect(waiting).toEqual({ heroes: { count: 1, tone: "reward" } });
    expect(doorsOf(at(MAX_RELEASED_TIER))).not.toContain("collection");
  });

  it("sur la Cellule, le chantier à l'arrêt s'ajoute à ce qui attend sous la lame", () => {
    const base = createPlayer(1, 0, 1000);
    const rich = { sugar: 1e6 * MICRO, bricks: 1e6 * MICRO, proteins: 1e6 * MICRO };
    const idle = { ...base, tier: 8, now: 1e9, resources: { ...base.resources, ...rich } };
    const waiting = tabsWaiting({ genes: { count: 1, tone: "reward" } }, at(8), idle);
    expect(waiting.cell?.count).toBe(1);
    expect(waiting.more?.count).toBe(1);
  });
});

describe("passer d'un onglet à l'autre", () => {
  const top = at(MAX_RELEASED_TIER);
  const home = { tab: "cell", rubric: "slide" } as const;

  it("compte l'onglet puis la rubrique, et retient la rubrique ouverte", () => {
    const move = moveTo(home, {}, { tab: "stories", rubric: "defense" }, top);
    expect(move.place).toEqual({ tab: "stories", rubric: "defense" });
    expect(move.gestures).toEqual(["tabRivals", "rubDefense"]);
    expect(move.memory).toEqual({ stories: "defense" });
  });

  it("rouvre, sans rubrique dite, celle qu'on y lisait", () => {
    const move = moveTo(home, { stories: "defense" }, { tab: "stories" }, top);
    expect(move.place).toEqual({ tab: "stories", rubric: "defense" });
  });

  it("ne compte rien quand on touche ce qui est déjà ouvert", () => {
    const here = { tab: "stories", rubric: "defense" } as const;
    const move = moveTo(here, { stories: "defense" }, { tab: "stories" }, top);
    expect(move.gestures).toEqual([]);
  });

  it("change de rubrique sans recompter l'onglet", () => {
    const here = { tab: "stories", rubric: "reports" } as const;
    expect(moveTo(here, {}, { tab: "stories", rubric: "defense" }, top).gestures).toEqual([
      "rubDefense",
    ]);
  });

  it("revenir à la lame compte l'onglet, pas de rubrique", () => {
    const here = { tab: "map", rubric: "chart" } as const;
    const move = moveTo(here, { map: "chart" }, { tab: "cell" }, top);
    expect(move.place).toEqual(home);
    expect(move.gestures).toEqual(["tabCell"]);
    const back = moveTo(
      { tab: "cell", rubric: "genes" },
      {},
      { tab: "cell", rubric: "slide" },
      top,
    );
    expect(back.gestures).toEqual([]);
  });

  it("« Voir sur la carte » mène des rapports à la carte, même si l'on y lisait autre chose", () => {
    const reports = { tab: "stories", rubric: "reports" } as const;
    const move = moveTo(reports, { map: "events" }, { tab: "map", rubric: "chart" }, top);
    expect(move.place).toEqual({ tab: "map", rubric: "chart" });
    expect(move.gestures).toEqual(["tabMap", "rubChart"]);
    expect(readsReports(move.place)).toBe(false);
  });

  it("les rapports ne sont lus que dans leur rubrique", () => {
    expect(readsReports({ tab: "stories", rubric: "reports" })).toBe(true);
    expect(readsReports({ tab: "stories", rubric: "defense" })).toBe(false);
    expect(readsReports(home)).toBe(false);
  });

  it("les fils d'alliance : l'alliance toujours ; les rivaux et les récits, l'océan ouvert", () => {
    expect(readsFeeds({ tab: "more", rubric: "chat" }, false)).toBe(true);
    expect(readsFeeds({ tab: "map", rubric: "rivals" }, false)).toBe(false);
    expect(readsFeeds({ tab: "map", rubric: "rivals" }, true)).toBe(true);
    expect(readsFeeds({ tab: "stories", rubric: "defense" }, true)).toBe(true);
    expect(readsFeeds({ tab: "more", rubric: "power" }, true)).toBe(false);
    expect(readsFeeds(home, true)).toBe(false);
  });
});

/**
 * Tout en haut des eaux, chaque organite au niveau de l'APEX, le prix de la sortie en réserve, la
 * course ouverte : prêt à sortir.
 */
function readyToLeave(patch: Partial<PlayerState> = {}): PlayerState {
  const base = createPlayer(1, 0, 1000);
  const level = BALANCE.apex.allBuildingsLevel;
  const organelles = Object.fromEntries(ORGANELLE_IDS.map((id) => [id, level]));
  return {
    ...base,
    tier: MAX_RELEASED_TIER,
    zone: ZONE_COUNT - 1,
    organelles: { ...base.organelles, ...organelles },
    // Juste de quoi payer la sortie : rien d'autre ne s'allume pour autant.
    resources: apexOffer(base).cost,
    // Les coffres d'arrivée déjà ouverts : la pastille des coffres ne compte que ceux du test.
    heroes: { ...base.heroes, chests: 0, arrival: 0 },
    ...patch,
  };
}

/** Un joueur qui a ouvert ses coffres d'arrivée. */
function opened(state: PlayerState): PlayerState {
  return { ...state, heroes: { ...state.heroes, chests: 0, arrival: 0 } };
}

describe("d'où viennent les pastilles", () => {
  const calm = {
    mutationReady: false,
    chestsReady: 0,
    stockFresh: 0,
    attacked: false,
    newReports: 0,
    allianceToDo: 0,
    state: opened(createPlayer(1, 0, 1000)),
  };

  it("rien n'attend : aucune pastille", () => {
    expect(rubricsWaiting(calm)).toEqual({});
  });

  it("les coffres de héros à ouvrir s'ajoutent aux tâches finies, dès l'arrivée (ADR 0139)", () => {
    const arrived = createPlayer(1, 0, 1000);
    expect(rubricsWaiting({ ...calm, state: arrived }).chests).toEqual({
      count: arrived.heroes.chests,
      tone: "reward",
    });
    expect(rubricsWaiting({ ...calm, chestsReady: 2, state: arrived }).chests?.count).toBe(
      arrived.heroes.chests + 2,
    );
  });

  it("chaque chose attend dans sa rubrique, avec sa teinte", () => {
    expect(
      rubricsWaiting({
        mutationReady: true,
        chestsReady: 2,
        stockFresh: 3,
        attacked: true,
        newReports: 4,
        allianceToDo: 1,
        // La sortie des eaux est possible maintenant : rien ne la retient. Chantier et évolution
        // occupés : la cellule n'a rien à réclamer ici.
        state: readyToLeave({
          construction: { organelle: "reticulum", toLevel: 20, endsAt: 5000, helped: false },
          research: { evolution: EVOLUTION_IDS[0], toLevel: 1, endsAt: 5000 },
        }),
      }),
    ).toEqual({
      genes: { count: 1, tone: "reward" },
      chests: { count: 2, tone: "reward" },
      stock: { count: 3, tone: "alert" },
      defense: { count: 1, tone: "alert" },
      reports: { count: 4, tone: "alert" },
      help: { count: 1, tone: "alert" },
      apex: { count: 1, tone: "reward" },
    });
  });

  it("la course à l'APEX ne s'allume que quand le joueur peut partir maintenant", () => {
    const apex = (state: PlayerState) => rubricsWaiting({ ...calm, state }).apex;
    expect(apex(readyToLeave())).toEqual({ count: 1, tone: "reward" });
    // Ouverte du jour 17 à la fin, elle ne réclame rien tant qu'il manque quelque chose.
    expect(apex(readyToLeave({ zone: ZONE_COUNT - 2 }))).toBeUndefined();
    const ready = readyToLeave();
    const short = { ...ready.organelles, wall: BALANCE.apex.allBuildingsLevel - 1 };
    expect(apex({ ...ready, organelles: short })).toBeUndefined();
    const cost = apexOffer(ready).cost;
    // Une pastille, c'est une action possible : sans de quoi payer, la fiche dit ce qui manque.
    expect(apex(readyToLeave({ resources: { ...cost, sugar: cost.sugar - 1 } }))).toBe(undefined);
    // En route, ou déjà sur la terre ferme : plus rien à faire ici.
    expect(apex(readyToLeave({ apex: { endsAt: 5000, place: 0 } }))).toBeUndefined();
    expect(apex(readyToLeave({ apex: { endsAt: 500, place: 3 } }))).toBeUndefined();
    // Avant son palier, la course n'existe pas.
    expect(apex(readyToLeave({ tier: BALANCE.apex.tier - 1 }))).toBeUndefined();
  });

  it("le nom lu à voix haute dit ce qui attend, et rien de plus quand rien n'attend", () => {
    expect(waitingLabel("fr", "Rivaux", undefined)).toBe("Rivaux");
    expect(waitingLabel("fr", "Rivaux", { count: 0, tone: "alert" })).toBe("Rivaux");
    expect(waitingLabel("fr", "Rivaux", { count: 3, tone: "alert" })).toBe("Rivaux, 3 en attente");
    // Une récompense se dit autrement qu'une tâche : la voix double la couleur (G-57).
    expect(waitingLabel("en", "Quests", { count: 120, tone: "reward" })).toBe(
      "Quests, 120 to collect",
    );
    expect(waitingLabel("fr", "Gènes", { count: 2, tone: "reward" })).toBe("Gènes, 2 à prendre");
  });

  it("une pastille ne dépasse pas 99", () => {
    expect(BADGE_MAX).toBe(99);
    expect(badgeNumber(7)).toBe(7);
    expect(badgeNumber(99)).toBe(99);
    expect(badgeNumber(250)).toBe(99);
  });
});

/** Les sources de l'écran, telles qu'elles sont écrites (le client n'a pas les types de Node). */
const sources = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
        readdirSync: (path: URL, options: { recursive: true }) => string[];
      };
    };
  }
).process.getBuiltinModule("node:fs");
const root = new URL("../", import.meta.url);

// Les sources de l'écran qui reviennent à la Cellule sans dire la lame, lues une fois pour le
// fichier, comme les autres tests qui lisent le dossier.
const bare = sources
  .readdirSync(root, { recursive: true })
  .filter((path) => /\.tsx?$/.test(path) && !/\.test\.tsx?$/.test(path))
  .filter((path) => /\bgo\(\s*"cell"\s*\)/.test(sources.readFileSync(new URL(path, root), "utf8")));

describe("revenir à la cellule (ADR 0134)", () => {
  it("chaque chemin vers la Cellule dit la lame : l'onglet retient une rubrique d'évolution", () => {
    // Sans rubrique, l'onglet Cellule rouvre celle qu'on y lisait (Évolutions, Troupes, Gènes) :
    // « Revenir à la cellule », le retour de la carte ou la fiche d'un organite n'y verraient
    // pas la cellule.
    expect(bare).toEqual([]);
    expect(
      moveTo(
        { tab: "map", rubric: "chart" },
        { cell: "genes" },
        { tab: "cell", rubric: "slide" },
        at(MAX_RELEASED_TIER),
      ).place,
    ).toEqual({ tab: "cell", rubric: "slide" });
  });
});
