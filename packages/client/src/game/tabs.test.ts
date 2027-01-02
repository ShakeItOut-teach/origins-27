import { MICRO, ZONE_COUNT, apexOffer, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import {
  BALANCE,
  EVOLUTION_IDS,
  GESTURES,
  MAX_RELEASED_TIER,
  ORGANELLE_IDS,
  elementTier,
} from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  ALLIANCE_PARTS,
  BADGE_MAX,
  TABS,
  badgeNumber,
  addWaiting,
  HOMES,
  barShown,
  pageRow,
  isInner,
  gestureName,
  moveTo,
  onSlide,
  readsFeeds,
  readsReports,
  rubricsWaiting,
  waitingLabel,
  rubricGesture,
  rubricsOf,
  settlePlace,
  tabGesture,
  tabsOf,
  tabsWaiting,
} from "./tabs";
import { fighter } from "./essences.fixture";
import type { Rubric, Tab } from "./tabs";

const at = (tier: number, inAlliance = true) => ({ tier, inAlliance });

describe("le jeu par six onglets (ADR 0172) : chaque onglet arrive avec sa première page", () => {
  it("au tout début, la cellule seule, sans autre rubrique", () => {
    for (const tier of [0, 1, 2]) {
      expect(tabsOf(at(tier))).toEqual(["cell"]);
      expect(rubricsOf("cell", at(tier))).toEqual(["slide"]);
    }
  });

  it("les gènes ouvrent Évoluer, après la première récolte", () => {
    expect(tabsOf(at(3))).not.toContain("evolve");
    expect(tabsOf(at(4))).toContain("evolve");
    expect(rubricsOf("evolve", at(4))).toContain("genes");
  });

  it("la carte arrive au palier 3, le stock, les héros et les rapports au palier 4, les rivaux au 5", () => {
    expect(tabsOf(at(3))).toEqual(["cell", "map"]);
    expect(rubricsOf("map", at(3))).toEqual(["chart"]);
    expect(rubricsOf("cell", at(4))).toEqual(["slide", "chests", "collection", "stock"]);
    expect(rubricsOf("cell", at(5))).toContain("defense");
    expect(rubricsOf("stories", at(4))).toEqual(["reports"]);
    expect(rubricsOf("stories", at(5))).toEqual(["reports", "rivals"]);
  });

  it("la saison arrive avec son classement, l'alliance seulement avec une alliance", () => {
    expect(tabsOf(at(5))).not.toContain("season");
    expect(tabsOf(at(5.5))).toContain("season");
    for (const tier of [5.5, 6]) {
      expect(rubricsOf("season", at(tier))).toEqual(["power"]);
      expect(pageRow("season", at(tier))).toEqual([]);
    }
    expect(rubricsOf("season", at(7))).toEqual(["power", "contest"]);
    expect(rubricsOf("season", at(12))).toEqual([
      "power",
      "apex",
      "gazette",
      "species",
      "contest",
      "museum",
    ]);
    expect(tabsOf(at(8))).not.toContain("alliance");
    expect(tabsOf(at(9, false))).not.toContain("alliance");
    expect(rubricsOf("alliance", at(9))).toEqual([...ALLIANCE_PARTS]);
  });

  it("au dernier palier, les six onglets, dans l'ordre de la barre", () => {
    expect(tabsOf(at(MAX_RELEASED_TIER))).toEqual([...TABS]);
    expect(TABS).toEqual(["cell", "evolve", "map", "stories", "season", "alliance"]);
  });

  it("à aucun palier, un onglet n'est vide", () => {
    for (let tier = 0; tier <= MAX_RELEASED_TIER; tier++) {
      for (const tab of tabsOf(at(tier))) {
        expect(rubricsOf(tab, at(tier)).length).toBeGreaterThan(0);
      }
    }
  });

  it("rien n'est perdu ni en double : chaque page d'avant a un seul onglet", () => {
    const before: readonly Rubric[] = [
      ...(["slide", "chart", "events", "calendar", "cell", "troops", "genes"] as const),
      ...(["chests", "collection", "stock", "contest", "rivals", "defense", "reports"] as const),
      ...(["power", "gazette", "species", "apex", "museum"] as const),
      ...ALLIANCE_PARTS,
    ];
    const now: readonly Rubric[] = TABS.flatMap((tab) => rubricsOf(tab, at(MAX_RELEASED_TIER)));
    expect([...now].sort()).toEqual([...before].sort());
  });

  it("la rangée d'un onglet montre ses pages, sauf celles qu'un organite ou un repère ouvre", () => {
    const top = at(MAX_RELEASED_TIER);
    expect(pageRow("cell", top)).toEqual([]);
    expect(pageRow("map", top)).toEqual([]);
    expect(pageRow("evolve", top)).toEqual(["cell", "troops", "genes"]);
    expect(pageRow("stories", top)).toEqual(["reports", "rivals"]);
    expect(pageRow("season", top)).toHaveLength(6);
    expect(pageRow("alliance", top)).toEqual([...ALLIANCE_PARTS]);
    for (const tab of TABS) {
      for (const rubric of rubricsOf(tab, top)) {
        const reached = pageRow(tab, top).includes(rubric) || HOMES[tab] === rubric;
        expect(reached, rubric).toBe(!isInner(rubric));
      }
    }
  });

  it("la barre paraît dès un deuxième onglet ; seule, elle ramène d'une page à la cellule", () => {
    expect(barShown({ tab: "cell", rubric: "slide" }, ["cell"])).toBe(false);
    expect(barShown({ tab: "cell", rubric: "chests" }, ["cell"])).toBe(true);
    expect(barShown({ tab: "cell", rubric: "slide" }, ["cell", "evolve"])).toBe(true);
  });

  it("une page seule n'a pas de rangée", () => {
    expect(pageRow("evolve", at(2))).toEqual([]);
    expect(pageRow("season", at(7))).toEqual(["power", "contest"]);
  });
});

describe("la place montrée suit ce qui existe", () => {
  it("un onglet pas encore ouvert ramène à la lame ; une page fermée, à la première", () => {
    const slide = { tab: "cell", rubric: "slide" };
    expect(settlePlace({ tab: "alliance", rubric: "chat" }, at(12, false))).toEqual(slide);
    expect(settlePlace({ tab: "map", rubric: "chart" }, at(1))).toEqual(slide);
    expect(settlePlace({ tab: "cell", rubric: null }, at(0))).toEqual(slide);
    expect(settlePlace({ tab: "cell", rubric: "stock" }, at(1))).toEqual(slide);
    expect(settlePlace({ tab: "season", rubric: "museum" }, at(7))).toEqual({
      tab: "season",
      rubric: "power",
    });
  });

  it("la lame est sous les yeux sur la cellule, et seulement là", () => {
    expect(onSlide({ tab: "cell", rubric: null })).toBe(true);
    expect(onSlide({ tab: "cell", rubric: "slide" })).toBe(true);
    expect(onSlide({ tab: "cell", rubric: "chests" })).toBe(false);
    expect(onSlide({ tab: "map", rubric: "chart" })).toBe(false);
  });
});

describe("chaque onglet et chaque rubrique ouverts sont comptés (règle C-17)", () => {
  it("leurs gestes sont tous dans la liste que le serveur accepte ; la lame n'en a pas", () => {
    for (const tab of TABS) {
      expect(GESTURES).toContain(tabGesture(tab));
      for (const rubric of rubricsOf(tab, at(MAX_RELEASED_TIER))) {
        const gesture = rubricGesture(rubric);
        if (rubric === "slide") expect(gesture).toBeNull();
        else expect(GESTURES).toContain(gesture);
      }
    }
  });

  it("les onglets gardent les gestes de ceux qu'ils prolongent ; les anciens gardent leur nom", () => {
    const names: Record<Tab, string> = {
      cell: "tabCell",
      evolve: "tabEvolve",
      map: "tabMap",
      stories: "tabRivals",
      season: "tabSeason",
      alliance: "tabAlliance",
    };
    for (const tab of TABS) {
      expect(tabGesture(tab)).toBe(names[tab]);
      expect(gestureName(names[tab])).toBe(`tab.${tab}`);
    }
    expect(gestureName("tabQuests")).toBe("tab.heroes");
    expect(gestureName("tabRanking")).toBe("tab.more");
    expect(gestureName("rubTeam")).toBe("rub.team");
  });
});

describe("les pastilles d'attente", () => {
  it("une récompense ne grossit jamais le nombre d'une alerte", () => {
    const alert = { count: 1, tone: "alert", idle: 1 } as const;
    const reward = { count: 10, tone: "reward" } as const;
    expect(addWaiting(alert, reward)).toEqual(alert);
    expect(addWaiting(reward, alert)).toEqual(alert);
    expect(addWaiting(undefined, { count: 0, tone: "alert" })).toBeUndefined();
    expect(addWaiting({ count: 1, tone: "reward" }, undefined)).toEqual({
      count: 1,
      tone: "reward",
    });
  });
});

describe("la pastille d'un onglet", () => {
  it("chaque page compte pour son onglet, celles des organites pour la Cellule", () => {
    expect(
      tabsWaiting(
        {
          chests: { count: 2, tone: "reward" },
          stock: { count: 1, tone: "alert" },
          genes: { count: 1, tone: "reward" },
          reports: { count: 3, tone: "alert" },
        },
        at(4),
      ),
    ).toEqual({
      cell: { count: 1, tone: "alert" },
      evolve: { count: 1, tone: "reward" },
      stories: { count: 3, tone: "alert" },
    });
  });

  it("ce qui attend dans une alliance quittée ne compte plus", () => {
    const help = { help: { count: 1, tone: "alert" } } as const;
    expect(tabsWaiting(help, at(12))).toEqual({ alliance: help.help });
    expect(tabsWaiting(help, at(12, false))).toEqual({});
  });

  it("sur la Cellule, le chantier à l'arrêt passe devant les coffres qui attendent", () => {
    const base = createPlayer(1, 0, 1000);
    const rich = { sugar: 1e6 * MICRO, bricks: 1e6 * MICRO, proteins: 1e6 * MICRO };
    const idle = { ...base, tier: 8, now: 1e9, resources: { ...base.resources, ...rich } };
    const waiting = tabsWaiting({ genes: { count: 1, tone: "reward" } }, at(8), idle);
    expect(waiting.cell?.count).toBe(1);
    expect(waiting.evolve?.count).toBe(1);
    const chests = { count: 10, tone: "reward" } as const;
    expect(tabsWaiting({ chests }, at(8), idle).cell).toEqual({ count: 1, tone: "alert", idle: 1 });
    expect(tabsWaiting({ chests }, at(8)).cell).toEqual(chests);
  });
});

describe("passer d'un onglet à l'autre", () => {
  const top = at(MAX_RELEASED_TIER);
  const home = { tab: "cell", rubric: "slide" } as const;

  it("compte l'onglet puis la rubrique", () => {
    const move = moveTo(home, { tab: "stories", rubric: "rivals" }, top);
    expect(move.place).toEqual({ tab: "stories", rubric: "rivals" });
    expect(move.gestures).toEqual(["tabRivals", "rubRivals"]);
  });

  it("sans rubrique dite, un onglet ouvre sa page d'arrivée (ADR 0138)", () => {
    expect(moveTo(home, { tab: "map", rubric: null }, top).place).toEqual({
      tab: "map",
      rubric: "chart",
    });
  });

  it("ne compte rien quand on touche ce qui est déjà ouvert", () => {
    const here = { tab: "cell", rubric: "defense" } as const;
    const move = moveTo(here, here, top);
    expect(move.gestures).toEqual([]);
  });

  it("change de rubrique sans recompter l'onglet", () => {
    const here = { tab: "stories", rubric: "reports" } as const;
    expect(moveTo(here, { tab: "stories", rubric: "rivals" }, top).gestures).toEqual(["rubRivals"]);
    const chests = { tab: "cell", rubric: "chests" } as const;
    expect(moveTo(chests, { tab: "cell", rubric: "defense" }, top).gestures).toEqual([
      "rubDefense",
    ]);
  });

  it("revenir à la lame compte l'onglet, pas de rubrique", () => {
    const here = { tab: "map", rubric: "chart" } as const;
    const move = moveTo(here, { tab: "cell", rubric: null }, top);
    expect(move.place).toEqual(home);
    expect(move.gestures).toEqual(["tabCell"]);
    const back = moveTo({ tab: "cell", rubric: "chests" }, { tab: "cell", rubric: "slide" }, top);
    expect(back.gestures).toEqual([]);
  });

  it("« Voir sur la carte » mène des rapports à la carte", () => {
    const reports = { tab: "stories", rubric: "reports" } as const;
    const move = moveTo(reports, { tab: "map", rubric: "chart" }, top);
    expect(move.place).toEqual({ tab: "map", rubric: "chart" });
    expect(move.gestures).toEqual(["tabMap", "rubChart"]);
    expect(readsReports(move.place)).toBe(false);
  });

  it("les rapports ne sont lus que dans leur rubrique", () => {
    expect(readsReports({ tab: "stories", rubric: "reports" })).toBe(true);
    expect(readsReports({ tab: "cell", rubric: "defense" })).toBe(false);
    expect(readsReports(home)).toBe(false);
  });

  it("les fils d'alliance : l'alliance toujours ; les rivaux et les récits, l'océan ouvert", () => {
    expect(readsFeeds({ tab: "alliance", rubric: "chat" }, false)).toBe(true);
    expect(readsFeeds({ tab: "stories", rubric: "rivals" }, false)).toBe(false);
    expect(readsFeeds({ tab: "stories", rubric: "rivals" }, true)).toBe(true);
    expect(readsFeeds({ tab: "cell", rubric: "defense" }, true)).toBe(true);
    expect(readsFeeds({ tab: "season", rubric: "power" }, true)).toBe(false);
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

  it("les coffres de héros à ouvrir s'ajoutent aux tâches finies, dès leur palier (ADR 0139)", () => {
    const arrived = { ...createPlayer(1, 0, 1000), tier: elementTier("heroes") };
    expect(rubricsWaiting({ ...calm, state: arrived }).chests).toEqual({
      count: arrived.heroes.chests,
      tone: "reward",
    });
    expect(rubricsWaiting({ ...calm, chestsReady: 2, state: arrived }).chests?.count).toBe(
      arrived.heroes.chests + 2,
    );
  });

  it("une étoile payable attend au Symbiosome, à partir de son palier (conseil 63)", () => {
    const ready = (tier: number) => {
      const state = { ...calm.state, tier };
      const owned = { "heros-limule": { level: 1, stars: 0, experience: 0 } };
      const cells = { ...state.heroes.cells, "heros-limule": 10 ** 4 };
      return { ...state, heroes: { ...state.heroes, owned, cells, amber: 10 ** 6 } };
    };
    expect(rubricsWaiting({ ...calm, state: ready(9) }).chests?.tone).toBe("reward");
    expect(rubricsWaiting({ ...calm, state: ready(3) }).chests).toBeUndefined();
  });

  it("des essences sans héros à suivre attendent au Symbiosome, à partir de leur palier (ADR 0256)", () => {
    const waiting = (tier: number) => fighter({ waiting: 3 }, { tier });
    expect(rubricsWaiting({ ...calm, state: waiting(8) }).chests).toEqual({
      count: 1,
      tone: "reward",
    });
    expect(rubricsWaiting({ ...calm, state: waiting(7) }).chests).toBeUndefined();
    expect(rubricsWaiting({ ...calm, state: fighter() }).chests).toBeUndefined();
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
          construction: {
            organelle: "reticulum",
            toLevel: 20,
            endsAt: 5000,
            durationMs: 5000,
            helped: false,
          },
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
  it("chaque chemin vers la Cellule dit la lame", () => {
    expect(bare).toEqual([]);
  });
});
