import { describe, expect, it } from "vitest";
import {
  BALANCE,
  HEROES,
  HERO_IDS,
  HERO_RARITIES,
  HeroRulesSchema,
  OrderSchema,
  RETIRED_ORGANELLES,
  UNLOCKS,
  UNOPENED_ORDERS,
} from ".";

function tierOf(order: string): number | undefined {
  return UNLOCKS.find((unlock) => unlock.orders.some((entry) => entry === order))?.tier;
}

describe("les héros (ADR 0135)", () => {
  it("quatorze héros, rangés par rareté comme le propriétaire l'a dit", () => {
    expect(HERO_IDS).toHaveLength(14);
    const by = (rarity: string) =>
      HERO_IDS.filter((id) => HEROES.heroes[id].rarity === rarity).map((id) => id.slice(6));
    expect(by("common")).toEqual(["ammonite", "limule", "bothriolepis"]);
    expect(by("uncommon")).toEqual(["coelacanthe", "tiktaalik", "archelon"]);
    expect(by("rare")).toEqual(["helicoprion", "ichtyosaure", "plesiosaure"]);
    expect(by("epic")).toEqual(["dunkleosteus", "basilosaurus"]);
    expect(by("legendary")).toEqual(["liopleurodon", "mosasaure"]);
    expect(by("mythic")).toEqual(["megalodon"]);
  });

  it("les rôles : défense, mixte, attaque, et deux héros de mouvement ; un Commun mène l’attaque", () => {
    const role = (name: string) => {
      const id = HERO_IDS.find((one) => one === `heros-${name}`);
      return id === undefined ? null : HEROES.heroes[id].role;
    };
    for (const name of ["ammonite", "bothriolepis", "archelon"]) {
      expect(role(name)).toBe("defense");
    }
    expect(role("coelacanthe")).toBe("mixed");
    expect(role("tiktaalik")).toBe("mixed");
    expect(role("ichtyosaure")).toBe("movement");
    expect(role("basilosaurus")).toBe("movement");
    // « A : la Limule devient un héros d’attaque » : « oui » (le propriétaire, 19/12/2026, ADR 0139).
    for (const name of ["limule", "helicoprion", "plesiosaure", "dunkleosteus", "megalodon"]) {
      expect(role(name)).toBe("attack");
    }
  });

  it("un bonus propre ne grossit la récolte ni le butin qu'à partir du Rare (ADR 0080, 0135)", () => {
    // Mesuré par les robots : un Peu commun qui récolte plus remplit la réserve trop souvent.
    const income = ["gather", "carry", "huntProteins", "sugarProduction", "bricksProduction"];
    for (const hero of HERO_IDS) {
      const { rarity, unique } = HEROES.heroes[hero];
      if (rarity === "common" || rarity === "uncommon") {
        expect(income, hero).not.toContain(unique.stat);
      }
    }
  });

  it("les chiffres du propriétaire : cellules, chances, dévorer, étoiles, coffres", () => {
    const rarity = HEROES.rarities;
    expect(rarity.legendary.cells).toBe(100);
    expect(rarity.mythic.cells).toBe(500);
    // 0,002 %, 0,01 %, 0,1 % et 1 %, en millionièmes.
    expect(rarity.mythic.heroPpm).toBe(20);
    expect(rarity.legendary.heroPpm).toBe(100);
    expect([rarity.epic, rarity.rare, rarity.uncommon].map((one) => one.heroPpm)).toEqual([
      1000, 1000, 1000,
    ]);
    expect(rarity.common.heroPpm).toBe(10000);
    expect(rarity.mythic.cellsPercent).toBe(5);
    expect(rarity.legendary.cellsPercent).toBe(7);
    expect(HEROES.devourPercent).toBe(25);
    expect(HEROES.maxStars).toBe(5);
    expect(HEROES.cellsPerChest).toBe(3);
    expect(HEROES.guaranteedEvery).toBe(100);
    expect(HEROES.arrivalChests).toBe(10);
    expect(HEROES.daily).toEqual({ perQuest: 1, allDone: 1 });
    expect(BALANCE.quests.perDay).toBe(5);
  });

  it("le Légendaire garanti : le soir du jour 23 pour qui fait toutes ses tâches (ADR 0139)", () => {
    const perDay = BALANCE.quests.perDay * HEROES.daily.perQuest + HEROES.daily.allDone;
    expect(HEROES.legendaryGuaranteed.chest).toBe(perDay * 23);
    expect(HEROES.legendaryGuaranteed.mythicPercent).toBe(20);
    const broken = (legendaryGuaranteed: object) =>
      HeroRulesSchema.safeParse({ ...HEROES, legendaryGuaranteed }).success;
    // Après le premier garanti (Peu commun ou mieux), et le Mythique plus rare que le Légendaire.
    expect(broken({ chest: HEROES.guaranteedEvery, mythicPercent: 20 })).toBe(false);
    expect(broken({ chest: 138, mythicPercent: 50 })).toBe(false);
  });

  it("le schéma refuse des parts qui ne font pas 100, un garanti Commun, une rareté sans héros", () => {
    const rarities = HEROES.rarities;
    expect(HeroRulesSchema.safeParse(HEROES).success).toBe(true);
    const broken = (patch: object) => HeroRulesSchema.safeParse({ ...HEROES, ...patch }).success;
    expect(
      broken({ rarities: { ...rarities, common: { ...rarities.common, cellsPercent: 35 } } }),
    ).toBe(false);
    expect(
      broken({
        rarities: {
          ...rarities,
          common: { ...rarities.common, guaranteedPercent: 5 },
          epic: { ...rarities.epic, guaranteedPercent: 0 },
        },
      }),
    ).toBe(false);
    const noMythic = {
      ...HEROES.heroes,
      "heros-megalodon": { ...HEROES.heroes["heros-megalodon"], rarity: "legendary" },
    };
    expect(broken({ heroes: noMythic })).toBe(false);
    const simulated = { ...HEROES.amber.simulated, raidWon: HEROES.amber.huntWon };
    expect(broken({ amber: { ...HEROES.amber, simulated } })).toBe(false);
    // Une espèce humaine rapporte plus qu'un organisme simulé (« plus sur les enemies PVP »).
    const human = { ...HEROES.amber.human, killsPerAmber: HEROES.amber.simulated.killsPerAmber };
    expect(broken({ amber: { ...HEROES.amber, human } })).toBe(false);
    expect(HERO_RARITIES.map((one) => rarities[one].cells)).toEqual([10, 20, 40, 70, 100, 500]);
  });

  it("ouverts avec leur écran (ADR 0139) : ouvrir et placer au palier 0, monter et dévorer avec les troupes", () => {
    for (const type of ["openHeroChest", "assignHero", "levelUpHero", "devourHero"] as const) {
      expect(UNOPENED_ORDERS).not.toContain(type);
    }
    expect(tierOf("openHeroChest")).toBe(0);
    expect(tierOf("assignHero")).toBe(0);
    // Le palier du contenu (ADR 0077, point 5) : monter et dévorer viennent avec les troupes.
    expect(HEROES.growTier).toBe(4);
    expect(tierOf("levelUpHero")).toBe(HEROES.growTier);
    expect(tierOf("devourHero")).toBe(HEROES.growTier);
  });

  it("les ordres des héros sont bornés par leur schéma", () => {
    const ok = (order: unknown) => OrderSchema.safeParse(order).success;
    expect(ok({ type: "openHeroChest", count: 1 })).toBe(true);
    expect(ok({ type: "openHeroChest", count: HEROES.openAtOnce + 1 })).toBe(false);
    expect(ok({ type: "openHeroChest", count: 0 })).toBe(false);
    expect(ok({ type: "assignHero", slot: "offense", hero: null })).toBe(true);
    expect(ok({ type: "assignHero", slot: "both", hero: "heros-limule" })).toBe(false);
    expect(ok({ type: "levelUpHero", hero: "heros-dragon" })).toBe(false);
    expect(ok({ type: "devourHero", eater: "heros-limule", eaten: "heros-ammonite" })).toBe(true);
    expect(ok({ type: "devourHero", eater: "heros-limule" })).toBe(false);
  });
});

describe("l'Emballeur et l'Estomac retirés (ADR 0135)", () => {
  it("aucun rang de cellules filles ne les demande", () => {
    for (const rank of BALANCE.troopRanks) {
      for (const id of rank.organelles) expect(RETIRED_ORGANELLES).not.toContain(id);
    }
    expect(RETIRED_ORGANELLES).toEqual(["golgi", "lysosome"]);
  });
});
