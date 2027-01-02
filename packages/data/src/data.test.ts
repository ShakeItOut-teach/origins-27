import { describe, expect, it } from "vitest";
import {
  ALLIANCE_SHOP_IDS,
  ALLIANCE_TECH_IDS,
  BANNER_IDS,
  BALANCE,
  BIRTH_ORGANELLES,
  BalanceSchema,
  FOSSIL_AGES,
  FOSSIL_IDS,
  GENE_FAMILIES,
  GENE_ROWS,
  GESTURE_KEEP_DAYS,
  GESTURE_MAX,
  GESTURES,
  GestureCountSchema,
  SEASON_DAYS,
  ZONE_EVENT_KINDS,
  en,
  enAddress,
  enLink,
  enPassage,
  enPassageEntry,
  fr,
  frAddress,
  frLink,
  frPassage,
  frPassageEntry,
  MAX_RELEASED_TIER,
  MUTATION_IDS,
  ORDER_TYPES,
  OrderSchema,
  ORGANELLE_IDS,
  TRAIT_IDS,
  UI_ELEMENT_IDS,
  UNLOCKS,
  elementTier,
  UNOPENED_ORDERS,
  ZONE_NAME_KEYS,
  ZONE_SCIENCE_KEYS,
  zoneNameKey,
  zoneScienceKey,
  CHAPTER_NAME_KEYS,
  chapterDay,
  CHEST_KIND_KEYS,
  chapterNameKey,
  LEAGUE_NAME_KEYS,
  leagueNameKey,
  REWARD_CHEST_KINDS,
  PIGMENT_HUES,
  PIGMENT_IDS,
  PLAIN_PORTRAIT,
  PigmentHuesSchema,
} from "./index";
import { gridIsFull } from "./gene-grid";
import { enArrivalFilm, frArrivalFilm } from "./arrival-film";
import { enCentrosomePage, frCentrosomePage } from "./centrosome-page";
import { enGuidePage, frGuidePage } from "./guide-page";
import { enLegal, frLegal } from "./i18n/legal";
import { enUpdates, enUpdatesScience, frUpdates, frUpdatesScience } from "./updates";
import { enMarchesPage } from "./i18n/en/marches-page";
import { frMarchesPage } from "./i18n/fr/marches-page";
import { enGuard, frGuard } from "./guard";

describe("table de déblocage", () => {
  it("les paliers se suivent à partir de 0", () => {
    const tiers = UNLOCKS.map((u) => u.tier).filter(Number.isInteger);
    expect(tiers).toEqual(tiers.map((_, i) => i));
    const all = UNLOCKS.map((u) => u.tier);
    expect(all).toEqual([...all].sort((one, other) => one - other));
  });

  it("un demi-palier n'attend qu'un jour et n'ouvre que de l'affichage : la partie ne le retient pas (ADR 0290)", () => {
    const halves = UNLOCKS.filter((u) => !Number.isInteger(u.tier));
    expect(halves).toEqual([
      { tier: 5.5, condition: null, minDay: 2, ui: ["power", "ranking", "leagues"], orders: [] },
    ]);
  });

  it("le palier 0 n'a aucune condition", () => {
    expect(UNLOCKS[0]).toMatchObject({ condition: null, minDay: null });
  });

  it("chaque ordre appartient à exactement un palier, ou attend encore d'être ouvert (ADR 0077)", () => {
    const all = UNLOCKS.flatMap((u) => u.orders);
    expect([...all, ...UNOPENED_ORDERS].sort()).toEqual([...ORDER_TYPES].sort());
  });

  it("un ordre qui attend d'être ouvert n'est dans aucun palier, et il n'y en a pas d'autre", () => {
    const all = new Set(UNLOCKS.flatMap((u) => u.orders));
    for (const order of UNOPENED_ORDERS) expect(all.has(order)).toBe(false);
    // Les 27 chemins, tant que RJ-09 ne les ouvre pas. Les héros sont ouverts avec leur écran
    // (ADR 0139).
    expect(UNOPENED_ORDERS).toEqual(["choosePath"]);
  });

  it("chaque élément d'interface appartient à exactement un palier", () => {
    const all = UNLOCKS.flatMap((u) => u.ui);
    expect([...all].sort()).toEqual([...UI_ELEMENT_IDS].sort());
  });

  it("tous les ordres existants sont dans les paliers livrés, sauf ceux qui attendent d'être ouverts", () => {
    const released = UNLOCKS.filter((u) => u.tier <= MAX_RELEASED_TIER).flatMap((u) => u.orders);
    expect([...released, ...UNOPENED_ORDERS].sort()).toEqual([...ORDER_TYPES].sort());
  });

  it("la file des chantiers s'ouvre une fois les deux premiers bâtiments finis, réglage et table d'accord (ADR 0279)", () => {
    const opens = UNLOCKS.find((unlock) => unlock.orders.includes("unqueue"));
    expect(opens?.ui).toContain("buildQueue");
    expect(opens?.orders).toContain("unqueue");
    expect(BALANCE.buildQueue).toEqual({ tier: opens?.tier, size: 5 });
  });

  it("les dates minimales ne reculent jamais", () => {
    let last = 0;
    for (const u of UNLOCKS) {
      if (u.minDay !== null) {
        expect(u.minDay).toBeGreaterThanOrEqual(last);
        last = u.minDay;
      }
    }
  });
});

describe("équilibrage", () => {
  it("refuse une donnée invalide", () => {
    const broken = { ...BALANCE, birth: { ...BALANCE.birth, sugar: -1 } };
    expect(BalanceSchema.safeParse(broken).success).toBe(false);
    expect(BalanceSchema.safeParse({ ...BALANCE, surprise: 1 }).success).toBe(false);
  });

  it("la première heure : la pause tient dans l'heure, et l'heure dans son délai (ADR 0248)", () => {
    const { energy } = BALANCE;
    const hour = energy.firstRefillSeconds;
    for (const [change, valid] of [
      [{ firstRefillPauseSeconds: hour, firstRefillWithinSeconds: hour }, true],
      [{ firstRefillPauseSeconds: hour + 1 }, false],
      [{ firstRefillWithinSeconds: hour - 1 }, false],
      [{ firstRefillPauseSeconds: 0 }, false],
    ] as const) {
      const changed = { ...BALANCE, energy: { ...energy, ...change } };
      expect(BalanceSchema.safeParse(changed).success, JSON.stringify(change)).toBe(valid);
    }
  });

  it("l'entretien de la version B (ADR 0093) : 9 millièmes de base, Sobriété à −3 % par niveau (ADR 0141)", () => {
    expect(BALANCE.troopUpkeep.milliPerSecond).toBe(9);
    expect(BALANCE.evolutions.frugal).toMatchObject({ stat: "upkeep", percentPerLevel: -3 });
    expect(BALANCE.evolutions.enzymes).toMatchObject({
      stat: "sugarProduction",
      percentPerLevel: 6,
    });
  });

  it("aucune évolution, à son plus haut niveau, ne retire tout d'une statistique : le plancher", () => {
    const research = (change: Partial<typeof BALANCE.research>) => ({
      ...BALANCE,
      research: { ...BALANCE.research, ...change },
    });
    expect(BALANCE.research.reductionFloorPercent).toBe(-60);
    expect(BalanceSchema.safeParse(research({ reductionFloorPercent: -99 })).success).toBe(true);
    expect(BalanceSchema.safeParse(research({ reductionFloorPercent: -100 })).success).toBe(false);
    expect(BalanceSchema.safeParse(research({ reductionFloorPercent: 1 })).success).toBe(false);
    // C'est le plancher qui protège : une réduction plus forte par niveau ne retire pas tout.
    const deep = {
      ...BALANCE,
      evolutions: {
        ...BALANCE.evolutions,
        frugal: { ...BALANCE.evolutions.frugal, percentPerLevel: -50 },
      },
    };
    expect(BalanceSchema.safeParse(deep).success).toBe(true);
    const free = { ...BALANCE, troopUpkeep: { ...BALANCE.troopUpkeep, milliPerSecond: 0 } };
    expect(BalanceSchema.safeParse(free).success).toBe(false);
  });

  it("la courbe du bonus des évolutions : croissance d'au moins 100 %, ancrage atteignable", () => {
    const research = (change: Partial<typeof BALANCE.research>) => ({
      ...BALANCE,
      research: { ...BALANCE.research, ...change },
    });
    // « 1.12% par niveau alors » (propriétaire, 20/12/2026) : chaque niveau rapporte 12 % de plus.
    expect(BALANCE.research).toMatchObject({ bonusGrowthPercent: 112, bonusAnchorLevel: 12 });
    expect(BalanceSchema.safeParse(research({ bonusGrowthPercent: 100 })).success).toBe(true);
    expect(BalanceSchema.safeParse(research({ bonusGrowthPercent: 99 })).success).toBe(false);
    expect(BalanceSchema.safeParse(research({ bonusGrowthPercent: 112.5 })).success).toBe(false);
    const top = BALANCE.research.maxLevel;
    expect(BalanceSchema.safeParse(research({ bonusAnchorLevel: 1 })).success).toBe(true);
    expect(BalanceSchema.safeParse(research({ bonusAnchorLevel: top })).success).toBe(true);
    expect(BalanceSchema.safeParse(research({ bonusAnchorLevel: top + 1 })).success).toBe(false);
    expect(BalanceSchema.safeParse(research({ bonusAnchorLevel: 0 })).success).toBe(false);
  });

  it("les courbes des organismes simulés couvrent toute la saison", () => {
    const { median, drive, quit } = BALANCE.ranking;
    for (const curve of Object.values(median)) {
      expect(curve[0]?.[0]).toBe(1);
      expect(curve[curve.length - 1]?.[0]).toBe(SEASON_DAYS);
      // Un organisme moyen ne perd jamais de terrain.
      curve.forEach((point, index) => {
        expect(point[1]).toBeGreaterThanOrEqual(curve[index - 1]?.[1] ?? 0);
      });
    }
    // L'élan va du moins ambitieux (centile 0) au plus ambitieux (centile 100), en montant.
    expect(drive[0]?.[0]).toBe(0);
    expect(drive[drive.length - 1]?.[0]).toBe(100);
    drive.forEach((point, index) => {
      expect(point[1]).toBeGreaterThan(drive[index - 1]?.[1] ?? -1);
    });
    expect(quit.fromDay).toBeLessThanOrEqual(quit.toDay);
    expect(quit.toDay).toBeLessThanOrEqual(SEASON_DAYS);
    // Une courbe dont les jours reculent est refusée.
    const broken = {
      ...BALANCE,
      ranking: {
        ...BALANCE.ranking,
        drive: [
          [0, 10],
          [0, 20],
        ],
      },
    };
    expect(BalanceSchema.safeParse(broken).success).toBe(false);
  });

  it("le premier organite est payable avec la réserve de départ", () => {
    const cheapest = Math.min(...ORGANELLE_IDS.map((id) => BALANCE.organelles[id].buildCost.sugar));
    expect(cheapest).toBeLessThanOrEqual(BALANCE.baseStorage.sugar);
  });

  it("les organites du palier 1 ne coûtent pas de briques (elles arrivent au palier 2)", () => {
    for (const id of ORGANELLE_IDS) {
      const o = BALANCE.organelles[id];
      if (o.tier < 2 && !BIRTH_ORGANELLES.includes(id)) expect(o.buildCost.bricks).toBe(0);
    }
  });

  const firstToBuild = ORGANELLE_IDS.filter(
    (id) => BALANCE.organelles[id].tier <= 1 && !BIRTH_ORGANELLES.includes(id),
  );

  it("il y a assez d'organites au palier 1 pour atteindre le palier 2", () => {
    const needed = UNLOCKS[2]?.condition?.atLeast ?? 0;
    expect(firstToBuild.length).toBeGreaterThanOrEqual(needed);
  });

  it("la Vacuole s'ouvre avant la page du stock, dont elle est le seul chemin (ADR 0172)", () => {
    expect(BALANCE.organelles.vacuole.tier).toBeLessThan(elementTier("stock"));
  });

  it("chaque mutation a un trait visible différent", () => {
    const traits = MUTATION_IDS.map((id) => BALANCE.mutations[id].trait);
    expect(new Set(traits).size).toBe(MUTATION_IDS.length);
    expect([...traits].sort()).toEqual([...TRAIT_IDS].sort());
  });

  it("la grille des gènes : quatre gènes par ligne, un par famille, et des gènes à écarter", () => {
    for (let row = 1; row <= GENE_ROWS; row += 1) {
      const families = MUTATION_IDS.filter((id) => BALANCE.mutations[id].row === row).map(
        (id) => BALANCE.mutations[id].family,
      );
      expect([...families].sort()).toEqual([...GENE_FAMILIES].sort());
    }
    expect(BALANCE.geneGrid.perRow).toBeLessThan(GENE_FAMILIES.length);
    // La première ligne s'ouvre avec l'ordre qui la choisit (B-23) : jamais plus bas.
    const opens = UNLOCKS.find((unlock) => unlock.orders.includes("chooseGenes"))?.tier;
    expect(BALANCE.geneGrid.rowTiers[0]).toBe(opens);
  });

  it("l'exemple du propriétaire suit la grille : métabolisme rapide, division rapide, dormance", () => {
    expect(BALANCE.mutations.fastMetabolism.row).toBe(1);
    expect(BALANCE.mutations.quickDivision.row).toBe(2);
    expect(BALANCE.mutations.dormancy.row).toBe(3);
  });

  it("la grille refuse une ligne qui manque d'une famille", () => {
    const broken = { ...BALANCE.mutations, thrift: { ...BALANCE.mutations.thrift, row: 1 } };
    expect(gridIsFull(broken)).toBe(false);
    expect(gridIsFull(BALANCE.mutations)).toBe(true);
  });
});

describe("alliances et événements", () => {
  it("les quatre sortes d'événements ont un poids, et les technologies couvrent trois directions", () => {
    for (const kind of ZONE_EVENT_KINDS) expect(BALANCE.events[kind].weight).toBeGreaterThan(0);
    const branches = new Set(ALLIANCE_TECH_IDS.map((id) => BALANCE.alliance.techs[id].branch));
    expect(branches.size).toBe(3);
    for (const id of ALLIANCE_TECH_IDS) {
      const tech = BALANCE.alliance.techs[id];
      expect(tech.stats.length === 0, id).toBe(
        ["reinforcements", "donations", "helping"].includes(id),
      );
    }
    expect(BALANCE.alliance.tier).toBe(BALANCE.events.tier);
    expect(chapterDay(BALANCE.alliance.tier)).toBe(9);
  });
});

describe("ordres", () => {
  it("accepte un ordre valide et refuse le reste", () => {
    expect(OrderSchema.safeParse({ type: "harvest", taps: 3 }).success).toBe(true);
    expect(OrderSchema.safeParse({ type: "harvest", taps: 0 }).success).toBe(false);
    expect(OrderSchema.safeParse({ type: "harvest", taps: 3, now: 5 }).success).toBe(false);
    expect(OrderSchema.safeParse({ type: "build", organelle: "castle" }).success).toBe(false);
    expect(OrderSchema.safeParse({ type: "fly" }).success).toBe(false);
  });

  it("les lieux de l'océan passent la validation : gisement, organisme, Léviathan", () => {
    const valid = (order: unknown): boolean => OrderSchema.safeParse(order).success;
    const party = { hunter: 1, armored: 0, swift: 0 };
    expect(valid({ type: "gather", deposit: "d:3:-4:1234" })).toBe(true);
    expect(valid({ type: "gather", deposit: "v:-2:5:1234:3" })).toBe(true);
    expect(valid({ type: "gather", deposit: "d:x:1:2" })).toBe(false);
    expect(valid({ type: "gather", deposit: "v:1:2:3" })).toBe(false);
    expect(valid({ type: "spyRival", rival: "o:499" })).toBe(true);
    expect(valid({ type: "spyRival", rival: "r:1:-1" })).toBe(true);
    expect(valid({ type: "sendRaid", rival: "o:12", party })).toBe(true);
    expect(valid({ type: "sendRaid", rival: "o:12345", party })).toBe(false);
    expect(valid({ type: "huntLeviathan", event: "e:1:-2:3456", party })).toBe(true);
    expect(valid({ type: "huntLeviathan", event: "p:1:-2:3456", party })).toBe(false);
    expect(valid({ type: "joinAlliance", banner: "krk" })).toBe(true);
    expect(valid({ type: "joinAlliance", banner: "moi" })).toBe(false);
    expect(valid({ type: "donate", tech: "pack" })).toBe(true);
    expect(valid({ type: "buyAlliance", item: "shield" })).toBe(true);
    expect(valid({ type: "claimGift" })).toBe(true);
    expect(valid({ type: "useBoost", target: "research" })).toBe(true);
    expect(valid({ type: "useBoost", target: "construction" })).toBe(true);
    expect(valid({ type: "useBoost", target: "rankResearch" })).toBe(true);
    const through = { goal: "finish", what: "troopRank", level: 3 };
    expect(valid({ type: "useBoost", target: "rankResearch", through })).toBe(true);
    expect(valid({ type: "useBoost", target: "hunt" })).toBe(false);
    expect(valid({ type: "openReward", index: 0 })).toBe(true);
    expect(valid({ type: "drill", power: "fury" })).toBe(true);
    expect(valid({ type: "leaveWater" })).toBe(true);
    expect(valid({ type: "leaveWater", now: 1 })).toBe(false);
    expect(valid({ type: "drill", power: "magie" })).toBe(false);
    expect(valid({ type: "setAutoHarvest", on: true })).toBe(true);
    expect(valid({ type: "setAutoHarvest", on: "oui" })).toBe(false);
    expect(valid({ type: "choosePigment", pigment: "cobalt" })).toBe(true);
    expect(valid({ type: "choosePigment", pigment: "or" })).toBe(false);
    expect(valid({ type: "choosePigment", pigment: 220 })).toBe(false);
    expect(valid({ type: "choosePortrait", ...PLAIN_PORTRAIT })).toBe(true);
    expect(valid({ type: "choosePortrait", ...PLAIN_PORTRAIT, figure: "licorne" })).toBe(false);
    expect(valid({ type: "choosePortrait", ...PLAIN_PORTRAIT, apexTitle: "none" })).toBe(false);
    expect(valid({ type: "choosePortrait", figure: "cell" })).toBe(false);
    expect(valid({ type: "openReward", index: -1 })).toBe(false);
    expect(valid({ type: "openReward" })).toBe(false);
    expect(valid({ type: "choosePath", path: "fermentation" })).toBe(true);
    expect(valid({ type: "choosePath", path: "flagellum" })).toBe(false);
    expect(valid({ type: "choosePath", path: "ocellus" })).toBe(true);
    expect(valid({ type: "choosePath", path: "eye" })).toBe(false);
    expect(valid({ type: "choosePath", path: "ocellus", fork: "sense" })).toBe(false);
    expect(valid({ type: "trainTroop", troop: "erythropsidinium", count: 2 })).toBe(true);
    expect(valid({ type: "choosePath", path: "greatPredator" })).toBe(true);
    expect(valid({ type: "choosePath", path: "predator" })).toBe(false);
    expect(valid({ type: "choosePath", path: "shell", fork: "body" })).toBe(false);
    expect(valid({ type: "trainTroop", troop: "volvox", count: 2 })).toBe(true);
    expect(valid({ type: "choosePath" })).toBe(false);
    expect(valid({ type: "choosePath", path: "fermentation", fork: "breath" })).toBe(false);
    expect(valid({ type: "sendRaid", rival: "o:12", party: { ...party, metopus: 3 } })).toBe(true);
    expect(valid({ type: "trainTroop", troop: "diatom", count: 2 })).toBe(true);
  });
});

describe("gestes comptés", () => {
  it("chaque geste a un nom court, sans doublon", () => {
    expect(new Set(GESTURES).size).toBe(GESTURES.length);
    for (const gesture of GESTURES) expect(gesture).toMatch(/^[a-zA-Z]{1,24}$/);
    expect(GESTURES).toEqual(
      expect.arrayContaining([
        "birthTyped",
        "birthSlid",
        "oldTroops",
        "birthsOpen",
        "closedTroops",
        "birthLast",
        "birthLotTen",
        "birthLotHundred",
        "partyAll",
        "partyThird",
        "partyJust",
        "partySlid",
        "partyTyped",
        "forecastJust",
      ]),
    );
  });

  it("un compte est un entier d'au moins 1 et d'au plus le plafond", () => {
    expect(GestureCountSchema.safeParse(1).success).toBe(true);
    expect(GestureCountSchema.safeParse(GESTURE_MAX).success).toBe(true);
    for (const wrong of [0, -1, 1.5, GESTURE_MAX + 1, "3", null]) {
      expect(GestureCountSchema.safeParse(wrong).success).toBe(false);
    }
  });

  it("le plafond et la durée restent dans les bornes que la base accepte", () => {
    expect(GESTURE_MAX).toBeGreaterThanOrEqual(1);
    expect(GESTURE_MAX).toBeLessThanOrEqual(1000);
    expect(GESTURE_KEEP_DAYS).toBeGreaterThanOrEqual(30);
    expect(GESTURE_KEEP_DAYS).toBeLessThanOrEqual(400);
  });
});

const APART: readonly (readonly [
  string,
  Readonly<Record<string, string>>,
  Readonly<Record<string, string>>,
])[] = [
  ["du retour d'un lien", frLink, enLink],
  ["du déménagement (ADR 0132)", frAddress, enAddress],
  ["du passage dans l'application (ADR 0237)", frPassage, enPassage],
  ["de l'entrée du passage (ADR 0237)", frPassageEntry, enPassageEntry],
  ["des règles et de la confidentialité", frLegal, enLegal],
  ["des notes de mise à jour", frUpdates, enUpdates],
  ["de la page du Centrosome", frCentrosomePage, enCentrosomePage],
  ["du guide de départ", frGuidePage, enGuidePage],
  ["du film de l'arrivée (ADR 0184)", frArrivalFilm, enArrivalFilm],
  ["des écrans du gardien (ADR 0202)", frGuard, enGuard],
  ["des marches et de la garde (ADR 0280)", frMarchesPage, enMarchesPage],
];

describe("textes", () => {
  it("les textes d'entrée du passage vivent dans leur propre fichier (ADR 0237, point 10)", async () => {
    const entry = await import("./i18n/passage-entry");
    expect(Object.keys(entry).sort()).toEqual(["enPassageEntry", "frPassageEntry"]);
    const screens = await import("./i18n/passage");
    expect(Object.keys(screens).sort()).toEqual(["enPassage", "frPassage"]);
  });

  it("aucun texte du passage n'écrit une durée en lettres", () => {
    const told = [...Object.values(frPassage), ...Object.values(enPassage)].join("\n");
    expect(told).not.toMatch(/quinze|dix|fifteen|\bten\b/i);
  });

  it("les textes du passage ne nomment aucune mécanique à débloquer (F-03)", () => {
    const told = [...Object.values(frPassage), ...Object.values(enPassage)].join("\n");
    expect(told).not.toMatch(/alliance|\bamis?\b|attaque|friend|attack/i);
  });

  it.each(APART)(
    "les textes %s : mêmes clés, aucun texte vide, aucune apostrophe droite, aucune clé partagée",
    (name, french, english) => {
      expect(Object.keys(english).sort()).toEqual(Object.keys(french).sort());
      for (const text of [...Object.values(french), ...Object.values(english)]) {
        expect(text.trim().length).toBeGreaterThan(0);
        expect(text).not.toContain("'");
      }
      const others = [fr, ...APART.filter(([other]) => other !== name).map(([, texts]) => texts)];
      const taken = new Set(others.flatMap((texts) => Object.keys(texts)));
      expect(Object.keys(french).filter((key) => taken.has(key))).toEqual([]);
    },
  );

  it("les noms des gestes, les statistiques et la triche restent hors des tables communes (ADR 0202)", () => {
    const common = Object.keys(fr).filter((key) => /^(?:gesture|stats|cheat)\./.test(key));
    expect(common.sort()).toEqual(["cheat.entry", "stats.percent"]);
  });

  it("les vrais termes des notes : mêmes clés dans les deux langues", () => {
    expect(Object.keys(enUpdatesScience)).toEqual(Object.keys(frUpdatesScience));
  });

  it("un texte qui envoie dans « Ma partie » pour l'e-mail ou les notifications nomme l'onglet Réglages", () => {
    const told = [
      [fr["account.unlinked"], en["account.unlinked"]],
      [frLink["link.again"], enLink["link.again"]],
      [frLink["link.kept.lost"], enLink["link.kept.lost"]],
      [frLink["link.kept.lostAlone"], enLink["link.kept.lostAlone"]],
      [frAddress["address.moved.again"], enAddress["address.moved.again"]],
    ] as const;
    for (const [french, english] of told) {
      expect(french).toMatch(/«\sMa partie\s», onglet Réglages/);
      expect(english).toContain("“My game”, Settings tab");
    }
  });

  it("après un lien refusé, rien ne dit que la partie n'a pas bougé", () => {
    expect(frLink["link.again"]).not.toContain("boug");
    expect(enLink["link.again"]).not.toContain("moved");
  });

  it("mêmes clés en français et en anglais, aucun texte vide", () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(fr).sort());
    for (const text of [...Object.values(fr), ...Object.values(en)]) {
      expect(text.trim().length).toBeGreaterThan(0);
    }
  });
  it("l'apostrophe est typographique, en français comme en anglais", () => {
    const texts = [...Object.entries(fr), ...Object.entries(en)];
    const straight = texts.filter(([, text]) => text.includes("'")).map(([key]) => key);
    expect(straight).toEqual([]);
  });

  it("chaque organite et chaque mutation a un nom et une explication", () => {
    const keys = new Set(Object.keys(fr));
    for (const id of ORGANELLE_IDS) {
      expect(keys.has(`organelle.${id}.name`)).toBe(true);
      expect(keys.has(`organelle.${id}.role`)).toBe(true);
    }
    for (const id of MUTATION_IDS) {
      expect(keys.has(`mutation.${id}.name`)).toBe(true);
      expect(keys.has(`mutation.${id}.effect`)).toBe(true);
    }
  });

  it("événements, bannières, technologies, boutique et fossiles ont leurs textes", () => {
    const keys = new Set(Object.keys(fr));
    for (const kind of ZONE_EVENT_KINDS) {
      expect(keys.has(`event.${kind}.name`)).toBe(true);
      expect(keys.has(`event.${kind}.text`)).toBe(true);
      expect(keys.has(`news.event.${kind}`)).toBe(true);
    }
    for (const id of BANNER_IDS) expect(keys.has(`banner.${id}.name`)).toBe(true);
    for (const id of ALLIANCE_TECH_IDS) expect(keys.has(`alliance.tech.${id}.name`)).toBe(true);
    for (const id of ALLIANCE_SHOP_IDS) expect(keys.has(`alliance.shop.${id}`)).toBe(true);
    for (const id of FOSSIL_IDS) {
      expect(keys.has(`fossil.${id}.name`)).toBe(true);
      expect(keys.has(`fossil.${id}.fact`)).toBe(true);
      expect(FOSSIL_AGES[id]).toBeGreaterThan(0);
    }
    // Un fossile par jour de saison.
    expect(FOSSIL_IDS).toHaveLength(SEASON_DAYS);
  });

  it("le déplacement a un prix par zone de l'océan", () => {
    expect(BALANCE.ocean.move.perCell).toHaveLength(BALANCE.ocean.zones.length);
  });

  it("un ami naît entre deux bornes dans l'ordre", () => {
    const accepts = (nearCells: number, farCells: number): boolean =>
      BalanceSchema.safeParse({
        ...BALANCE,
        ocean: { ...BALANCE.ocean, friend: { nearCells, farCells } },
      }).success;
    expect([accepts(59, 60), accepts(60, 60), accepts(61, 60)]).toEqual([true, false, false]);
  });

  it("chaque zone de l'océan et la terre ferme ont leur clé de nom", () => {
    expect(ZONE_NAME_KEYS).toHaveLength(BALANCE.ocean.zones.length + 1);
    BALANCE.ocean.zones.forEach((_, zone) => {
      expect(zoneNameKey(zone)).toBe(`zone.${String(zone)}.name`);
    });
    expect(zoneNameKey(-3)).toBe("zone.0.name");
    expect(zoneNameKey(99)).toBe("zone.4.name");
  });

  it("chaque zone de l'océan et la terre ferme ont leur clé de nom savant", () => {
    expect(ZONE_SCIENCE_KEYS).toHaveLength(BALANCE.ocean.zones.length + 1);
    BALANCE.ocean.zones.forEach((_, zone) => {
      expect(zoneScienceKey(zone)).toBe(`zone.${String(zone)}.science`);
    });
    expect(zoneScienceKey(-3)).toBe("zone.0.science");
    expect(zoneScienceKey(99)).toBe("zone.4.science");
  });

  it("chaque ligue a sa clé de nom, et chaque sorte de coffre la sienne", () => {
    expect(LEAGUE_NAME_KEYS).toHaveLength(BALANCE.leagues.length);
    BALANCE.leagues.forEach((_, league) => {
      expect(leagueNameKey(league)).toBe(`league.${String(league)}.name`);
    });
    expect(leagueNameKey(-1)).toBe("league.0.name");
    expect(leagueNameKey(42)).toBe("league.5.name");
    for (const kind of REWARD_CHEST_KINDS) {
      expect(CHEST_KIND_KEYS[kind]).toBe(`chest.kind.${kind}`);
    }
  });

  it("chaque palier a le nom de son chapitre, et les bornes tiennent", () => {
    const tiers = UNLOCKS.map((unlock) => unlock.tier);
    const last = Math.max(...tiers);
    expect(CHAPTER_NAME_KEYS).toHaveLength(tiers.length);
    for (const tier of tiers) {
      expect(chapterNameKey(tier)).toBe(`chapter.${String(tier)}.name`);
    }
    expect(chapterNameKey(-1)).toBe("chapter.0.name");
    expect(chapterNameKey(99)).toBe(`chapter.${String(last)}.name`);
  });
});

describe("les pigments de la cellule (ADR 0075)", () => {
  it("chaque pigment a sa teinte, un entier de 0 à 359, et deux ne se confondent pas", () => {
    expect(Object.keys(PIGMENT_HUES).sort()).toEqual([...PIGMENT_IDS].sort());
    const good = { ...PIGMENT_HUES };
    expect(PigmentHuesSchema.safeParse(good).success).toBe(true);
    expect(PigmentHuesSchema.safeParse({ ...good, ochre: 360 }).success).toBe(false);
    expect(PigmentHuesSchema.safeParse({ ...good, ochre: 35.5 }).success).toBe(false);
    expect(PigmentHuesSchema.safeParse({ ...good, ochre: good.madder }).success).toBe(false);
    const missing = Object.fromEntries(Object.entries(good).filter(([id]) => id !== "violet"));
    expect(PigmentHuesSchema.safeParse(missing).success).toBe(false);
  });
});
