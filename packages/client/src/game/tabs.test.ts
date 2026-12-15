import { ZONE_COUNT, apexOffer, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, EVOLUTION_IDS, GESTURES, MAX_RELEASED_TIER, ORGANELLE_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  BADGE_MAX,
  TABS,
  badgeNumber,
  addWaiting,
  moveTo,
  placeIn,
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

const at = (tier: number, inAlliance = true) => ({ tier, inAlliance });

describe("le jeu par onglets (ADR 0062) : chaque onglet arrive avec sa mécanique", () => {
  it("au tout début, la cellule seule : pas de barre d'onglets", () => {
    expect(tabsOf(at(0))).toEqual(["cell"]);
    expect(tabsOf(at(1))).toEqual(["cell"]);
  });

  it("le premier choix de gènes ouvre Évoluer, sa grille (ADR 0112)", () => {
    expect(tabsOf(at(2))).toEqual(["cell", "evolve"]);
    expect(rubricsOf("evolve", at(2))).toEqual(["genes"]);
  });

  it("la première mutation ouvre la carte", () => {
    expect(tabsOf(at(3))).toEqual(["cell", "map", "evolve"]);
    expect(rubricsOf("map", at(3))).toEqual(["chart"]);
  });

  it("la première chasse ouvre Évoluer et Quêtes", () => {
    expect(tabsOf(at(4))).toEqual(["cell", "map", "evolve", "quests"]);
    expect(rubricsOf("quests", at(4))).toEqual(["quests", "stock"]);
  });

  it("les rivaux arrivent au palier 5, avec leur défense et leurs rapports", () => {
    expect(tabsOf(at(5))).toContain("rivals");
    expect(rubricsOf("rivals", at(5))).toEqual(["rivals", "defense", "reports"]);
    expect(rubricsOf("rivals", at(4))).toEqual([]);
  });

  it("le classement arrive avec la puissance, puis s'allonge", () => {
    expect(tabsOf(at(6))).not.toContain("ranking");
    expect(rubricsOf("ranking", at(7))).toEqual(["power"]);
    expect(rubricsOf("ranking", at(12))).toEqual(["power", "gazette", "species", "apex", "museum"]);
  });

  it("l'alliance n'existe qu'avec une bannière, et à son palier", () => {
    expect(tabsOf(at(9, false))).not.toContain("alliance");
    expect(tabsOf(at(8, true))).not.toContain("alliance");
    expect(rubricsOf("alliance", at(9))).toEqual([
      "news",
      "help",
      "techs",
      "shop",
      "politics",
      "chat",
    ]);
  });

  it("au dernier palier, les sept onglets, dans l'ordre de l'atlas", () => {
    expect(tabsOf(at(MAX_RELEASED_TIER))).toEqual([...TABS]);
  });

  it("à aucun palier, un onglet n'est vide (sauf la cellule, qui est la page)", () => {
    for (let tier = 0; tier <= MAX_RELEASED_TIER; tier++) {
      for (const tab of tabsOf(at(tier))) {
        if (tab !== "cell") expect(rubricsOf(tab, at(tier)).length).toBeGreaterThan(0);
      }
    }
  });
});

describe("la place montrée suit ce qui existe", () => {
  it("un onglet pas encore ouvert ramène à la cellule", () => {
    expect(settlePlace({ tab: "alliance", rubric: "chat" }, at(5))).toEqual({
      tab: "cell",
      rubric: null,
    });
  });

  it("une rubrique absente laisse place à la première de l'onglet", () => {
    expect(settlePlace({ tab: "quests", rubric: "contest" }, at(4))).toEqual({
      tab: "quests",
      rubric: "quests",
    });
  });

  it("revenir dans un onglet rouvre la rubrique qu'on y lisait", () => {
    expect(placeIn("rivals", { rivals: "reports" }, at(9))).toEqual({
      tab: "rivals",
      rubric: "reports",
    });
    expect(placeIn("rivals", {}, at(9))).toEqual({ tab: "rivals", rubric: "rivals" });
  });
});

describe("chaque onglet et chaque rubrique ouverts sont comptés (règle C-17)", () => {
  it("leurs gestes sont tous dans la liste que le serveur accepte", () => {
    for (const tab of TABS) {
      expect(GESTURES).toContain(tabGesture(tab));
      for (const rubric of rubricsOf(tab, at(MAX_RELEASED_TIER))) {
        expect(GESTURES).toContain(rubricGesture(rubric));
      }
    }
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
  it("réunit celles de ses rubriques ouvertes, et ignore les autres", () => {
    expect(
      tabsWaiting(
        {
          quests: { count: 2, tone: "reward" },
          stock: { count: 1, tone: "alert" },
          reports: { count: 3, tone: "alert" },
        },
        at(4),
      ),
    ).toEqual({ quests: { count: 3, tone: "alert" } });
  });
});

describe("passer d'un onglet à l'autre", () => {
  const top = at(MAX_RELEASED_TIER);
  const home = { tab: "cell", rubric: null } as const;

  it("compte l'onglet puis la rubrique, et retient la rubrique ouverte", () => {
    const move = moveTo(home, {}, { tab: "rivals", rubric: "reports" }, top);
    expect(move.place).toEqual({ tab: "rivals", rubric: "reports" });
    expect(move.gestures).toEqual(["tabRivals", "rubReports"]);
    expect(move.memory).toEqual({ rivals: "reports" });
  });

  it("rouvre, sans rubrique dite, celle qu'on y lisait", () => {
    const move = moveTo(home, { rivals: "defense" }, { tab: "rivals" }, top);
    expect(move.place).toEqual({ tab: "rivals", rubric: "defense" });
  });

  it("ne compte rien quand on touche ce qui est déjà ouvert", () => {
    const here = { tab: "rivals", rubric: "defense" } as const;
    const move = moveTo(here, { rivals: "defense" }, { tab: "rivals" }, top);
    expect(move.gestures).toEqual([]);
  });

  it("change de rubrique sans recompter l'onglet", () => {
    const here = { tab: "rivals", rubric: "rivals" } as const;
    expect(moveTo(here, {}, { tab: "rivals", rubric: "defense" }, top).gestures).toEqual([
      "rubDefense",
    ]);
  });

  it("revenir à la cellule compte l'onglet, sans rubrique", () => {
    const here = { tab: "map", rubric: "chart" } as const;
    const move = moveTo(here, { map: "chart" }, { tab: "cell" }, top);
    expect(move.place).toEqual(home);
    expect(move.gestures).toEqual(["tabCell"]);
    expect(move.memory).toEqual({ map: "chart" });
  });

  it("« Voir sur la carte » mène des rapports à la carte, même si l'on y lisait autre chose", () => {
    const reports = { tab: "rivals", rubric: "reports" } as const;
    const move = moveTo(reports, { map: "events" }, { tab: "map", rubric: "chart" }, top);
    expect(move.place).toEqual({ tab: "map", rubric: "chart" });
    expect(move.gestures).toEqual(["tabMap", "rubChart"]);
    expect(readsReports(move.place)).toBe(false);
  });

  it("les rapports ne sont lus que dans leur rubrique", () => {
    expect(readsReports({ tab: "rivals", rubric: "reports" })).toBe(true);
    expect(readsReports({ tab: "rivals", rubric: "defense" })).toBe(false);
    expect(readsReports(home)).toBe(false);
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
    ...patch,
  };
}

describe("d'où viennent les pastilles", () => {
  const calm = {
    mutationReady: false,
    chestsReady: 0,
    stockFresh: 0,
    attacked: false,
    newReports: 0,
    allianceToDo: 0,
    state: createPlayer(1, 0, 1000),
  };

  it("rien n'attend : aucune pastille", () => {
    expect(rubricsWaiting(calm)).toEqual({});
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
      quests: { count: 2, tone: "reward" },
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
    expect(waitingLabel("en", "Quests", { count: 120, tone: "reward" })).toBe(
      "Quests, 120 waiting",
    );
  });

  it("une pastille ne dépasse pas 99", () => {
    expect(BADGE_MAX).toBe(99);
    expect(badgeNumber(7)).toBe(7);
    expect(badgeNumber(99)).toBe(99);
    expect(badgeNumber(250)).toBe(99);
  });
});
