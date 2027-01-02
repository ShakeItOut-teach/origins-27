import { describe, expect, it } from "vitest";
import {
  BALANCE,
  CHEST_RANKS,
  HEROES,
  HERO_IDS,
  HERO_RARITIES,
  HeroRulesSchema,
  OrderSchema,
  RETIRED_ORGANELLES,
  UNLOCKS,
  elementTier,
  UNOPENED_ORDERS,
  en,
  fr,
} from ".";
import { enArrivalFilm, frArrivalFilm } from "./arrival-film";
import { enCentrosomePage, frCentrosomePage } from "./centrosome-page";
import { enLegal, frLegal } from "./i18n/legal";
import { HERO_POWERS } from "./hero-powers";
import { enFriendsPage, frFriendsPage } from "./friends-page";
import { enGuard, frGuard } from "./guard";
import { enUpdates, frUpdates } from "./updates";

function tierOf(order: string): number | undefined {
  return UNLOCKS.find((unlock) => unlock.orders.some((entry) => entry === order))?.tier;
}

type HeroId = (typeof HERO_IDS)[number];

const GUARDS = ["sarcosuchus", "jaekelopterus", "leedsichthys"];
const RAIDERS = ["xiphactinus", "livyatan", "spinosaure"];

const withHero = (id: HeroId, patch: object) =>
  HeroRulesSchema.safeParse({
    ...HEROES,
    heroes: { ...HEROES.heroes, [id]: { ...HEROES.heroes[id], ...patch } },
  }).success;

describe("les héros (ADR 0135)", () => {
  it("vingt héros : les quatorze du propriétaire et les six géants de l'ADR 0293, par rareté", () => {
    expect(HERO_IDS).toHaveLength(20);
    const by = (rarity: string) =>
      HERO_IDS.filter((id) => HEROES.heroes[id].rarity === rarity).map((id) => id.slice(6));
    expect(by("common")).toEqual(["ammonite", "limule", "bothriolepis"]);
    expect(by("uncommon")).toEqual(["coelacanthe", "tiktaalik", "archelon"]);
    expect(by("rare")).toEqual(["helicoprion", "ichtyosaure", "plesiosaure"]);
    expect(by("epic")).toEqual(["dunkleosteus", "basilosaurus"]);
    expect(by("legendary")).toEqual([
      "liopleurodon",
      "mosasaure",
      "xiphactinus",
      "sarcosuchus",
      "jaekelopterus",
    ]);
    expect(by("mythic")).toEqual(["megalodon", "livyatan", "spinosaure", "leedsichthys"]);
  });

  it("les rôles : défense, mixte, attaque, et deux héros de mouvement ; un Commun mène l’attaque", () => {
    const role = (name: string) => {
      const id = HERO_IDS.find((one) => one === `heros-${name}`);
      return id === undefined ? null : HEROES.heroes[id].role;
    };
    for (const name of ["ammonite", "bothriolepis", "archelon", ...GUARDS]) {
      expect(role(name)).toBe("defense");
    }
    expect(role("coelacanthe")).toBe("mixed");
    expect(role("tiktaalik")).toBe("mixed");
    expect(role("ichtyosaure")).toBe("movement");
    expect(role("basilosaurus")).toBe("movement");
    // « A : la Limule devient un héros d’attaque » : « oui » (le propriétaire, 19/12/2026, ADR 0139).
    for (const name of [
      "limule",
      "helicoprion",
      "plesiosaure",
      "dunkleosteus",
      "megalodon",
      ...RAIDERS,
    ]) {
      expect(role(name)).toBe("attack");
    }
  });

  it("un bonus propre ne grossit la récolte ni le butin qu'à partir du Rare (ADR 0080, 0135)", () => {
    // Mesuré par les robots : un Peu commun qui récolte plus remplit la réserve trop souvent.
    const income = ["gather", "carry", "huntProteins", "sugarProduction", "bricksProduction"];
    for (const hero of HERO_IDS) {
      const { rarity, unique } = HEROES.heroes[hero];
      if (rarity === "common" || rarity === "uncommon") {
        expect(unique, hero).not.toBeNull();
        expect(income, hero).not.toContain(unique?.stat);
      }
    }
  });

  it("un pouvoir aux Légendaires et aux Mythiques seulement, à la place du bonus propre (ADR 0293)", () => {
    const powers = HERO_IDS.flatMap((id) => {
      const { rarity, role, power } = HEROES.heroes[id];
      return power === null ? [] : [[id.slice(6), rarity, role, power.id]];
    });
    expect(powers).toEqual([
      ["liopleurodon", "legendary", "attack", "critical"],
      ["mosasaure", "legendary", "attack", "dodge"],
      ["megalodon", "mythic", "attack", "jaws"],
      ["xiphactinus", "legendary", "attack", "sprint"],
      ["sarcosuchus", "legendary", "defense", "scales"],
      ["jaekelopterus", "legendary", "defense", "claws"],
      ["livyatan", "mythic", "attack", "jaws"],
      ["spinosaure", "mythic", "attack", "sail"],
      ["leedsichthys", "mythic", "defense", "colossus"],
    ]);
    expect(HERO_POWERS.length).toBeLessThanOrEqual(8);
    expect(new Set(powers.map(([, , , power]) => power)).size).toBe(HERO_POWERS.length);
    const dodge = HEROES.heroes["heros-mosasaure"].power;
    expect(withHero("heros-limule", { power: dodge })).toBe(false);
    expect(withHero("heros-limule", { power: dodge, unique: null })).toBe(false);
    expect(withHero("heros-mosasaure", { power: null })).toBe(false);
    expect(withHero("heros-mosasaure", { unique: { stat: "losses", percent: -15 } })).toBe(false);
  });

  it("un pouvoir double au moins en cinq étoiles, et un Mythique pèse plus lourd (ADR 0293)", () => {
    const effect = (stat: string, percent: number, perStar: number) => ({ stat, percent, perStar });
    const critical = (...effects: object[]) =>
      withHero("heros-liopleurodon", { power: { id: "critical", effects } });
    const attack = effect("attack", 10, 4);
    expect(critical(attack)).toBe(true);
    expect(critical(effect("attack", 10, 2))).toBe(true);
    expect(critical(effect("attack", 10, 1))).toBe(false);
    expect(critical(effect("attack", 10, 0))).toBe(false);
    expect(critical(effect("attack", 10, -4))).toBe(false);
    expect(critical()).toBe(false);
    expect(critical(attack, attack)).toBe(false);
    expect(critical(attack, effect("defense", 5, 2), effect("carry", 5, 2))).toBe(false);
    expect(critical(effect("carry", 10, 3))).toBe(true);
    expect(critical(effect("carry", 11, 3))).toBe(false);
    expect(critical(effect("attack", 16, 4), effect("defense", 15, 4))).toBe(true);
    expect(critical(effect("attack", 16, 4), effect("defense", 16, 4))).toBe(false);
    expect(critical(effect("attack", 10, 4), effect("losses", -6, -2))).toBe(true);
    expect(critical(effect("attack", 10, 5), effect("losses", -6, -2))).toBe(false);
  });

  it("le schéma refuse un pouvoir moins bon en tout, ou deux pouvoirs du même nom différents", () => {
    const attack = { stat: "attack", percent: 9, perStar: 3 };
    const sprint = (effects: object[]) =>
      withHero("heros-xiphactinus", { power: { id: "sprint", effects } });
    expect(sprint([attack])).toBe(false);
    expect(withHero("heros-jaekelopterus", { power: { id: "dodge", effects: [attack] } })).toBe(
      false,
    );
    const dodge = { stat: "losses", percent: -6, perStar: -2 };
    expect(withHero("heros-mosasaure", { power: { id: "dodge", effects: [dodge] } })).toBe(false);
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
    expect(HEROES.devourLevelDivisor).toBe(3);
    expect(HEROES.experience).toMatchObject({ timesPve: 1, timesLeviathan: 2, timesHuman: 10 });
    expect(HEROES.maxArmySharePercent).toBe(25);
    expect(HEROES.maxStars).toBe(5);
    expect(HEROES.arrivalChests).toBe(10);
    expect(HEROES.daily).toEqual({ perQuest: 1, allDone: 1 });
    expect(BALANCE.quests.perDay).toBe(5);
  });

  it("le Légendaire garanti tous les 50 coffres, un Mythique une fois sur cinq (ADR 0139)", () => {
    // « légendaire assuré au 50 ème », puis « Tous les 50 » (propriétaire, 19/12/2026).
    expect(HEROES.legendaryGuaranteed).toEqual({ every: 50, mythicPercent: 20 });
    const broken = (legendaryGuaranteed: object) =>
      HeroRulesSchema.safeParse({ ...HEROES, legendaryGuaranteed }).success;
    // Le Mythique reste plus rare que le Légendaire.
    expect(broken({ every: 50, mythicPercent: 50 })).toBe(false);
  });

  it("un héros Peu commun ou mieux tous les 25 coffres, qui divise les 50 du Légendaire (ADR 0175)", () => {
    expect(HEROES.guaranteedEvery).toBe(25);
    const { uncommon, rare, epic, legendary, mythic } = HEROES.rarities;
    const shares = [uncommon, rare, epic, legendary, mythic].map((one) => one.guaranteedPercent);
    expect(shares).toEqual([70, 25, 5, 0, 0]);
    const accepted = (guaranteedEvery: number) =>
      HeroRulesSchema.safeParse({ ...HEROES, guaranteedEvery }).success;
    expect([5, 10, 25].map(accepted)).toEqual([true, true, true]);
    expect([0, 12.5, 20, 30, 50, 100].map(accepted)).toEqual(Array(6).fill(false));
  });

  it.each([
    [
      "fr",
      {
        ...fr,
        ...frUpdates,
        ...frLegal,
        ...frGuard,
        ...frCentrosomePage,
        ...frArrivalFilm,
        ...frFriendsPage,
      },
    ],
    [
      "en",
      {
        ...en,
        ...enUpdates,
        ...enLegal,
        ...enGuard,
        ...enCentrosomePage,
        ...enArrivalFilm,
        ...enFriendsPage,
      },
    ],
  ] as const)(
    "%s : aucun texte ne garantit autre chose que le Légendaire, ni ne nomme le Peu commun",
    (_, texts) => {
      const promises = Object.entries(texts).filter(([, text]) => /garanti|guarant/i.test(text));
      expect(promises.map(([key]) => key).sort()).toEqual([
        "hero.guaranteedHit",
        "hero.legendaryMany",
        "hero.legendaryOne",
        "legend.guaranteed",
      ]);
      const uncommon = texts["heroRarity.uncommon"].toLowerCase();
      const naming = Object.entries(texts).filter(([, text]) =>
        text.toLowerCase().includes(uncommon),
      );
      expect(naming.map(([key]) => key)).toEqual(["heroRarity.uncommon"]);
    },
  );

  it("les rangs de coffre : de 3 cellules et 1 accélérateur à 10 et 10 (ADR 0139)", () => {
    const ranks = CHEST_RANKS.map((rank) => HEROES.chestRanks[rank]);
    // Les bornes du propriétaire : « 3 dans un coffre courant, jusqu'à 10 dans un coffre
    // exceptionnel », et des accélérateurs de 1 h à 10 h.
    expect(ranks.map((rank) => rank.essences)).toEqual([3, 5, 7, 10]);
    expect(ranks.map((rank) => rank.boosts)).toEqual([1, 3, 6, 10]);
    expect(ranks.map((rank) => rank.percent)).toEqual([70, 20, 8, 2]);
    expect(BALANCE.boost.minutes).toBe(60);
    expect(HEROES.nucleusChests).toBe(10);
    expect(BALANCE.chests.productionHours).toBe(2);
    const broken = (chestRanks: object) =>
      HeroRulesSchema.safeParse({ ...HEROES, chestRanks }).success;
    const { standard, rare } = HEROES.chestRanks;
    // Des parts qui ne font pas 100, un rang plus riche qui ne donne pas plus que le précédent.
    expect(broken({ ...HEROES.chestRanks, standard: { ...standard, percent: 71 } })).toBe(false);
    expect(broken({ ...HEROES.chestRanks, rare: { ...rare, essences: 3 } })).toBe(false);
  });

  it("le coffre de plus des tâches tire ses rangs plus généreusement (propriétaire, 19/12/2026)", () => {
    expect(HEROES.bonusRankPercent).toEqual({
      standard: 0,
      rare: 55,
      precious: 33,
      exceptional: 12,
    });
    const broken = (bonusRankPercent: object) =>
      HeroRulesSchema.safeParse({ ...HEROES, bonusRankPercent }).success;
    // Des parts qui ne font pas 100, les parts ordinaires, moins d'exceptionnels que l'ordinaire.
    expect(broken({ standard: 0, rare: 55, precious: 33, exceptional: 11 })).toBe(false);
    expect(broken({ standard: 70, rare: 20, precious: 8, exceptional: 2 })).toBe(false);
    expect(broken({ standard: 0, rare: 91, precious: 8, exceptional: 1 })).toBe(false);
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
    const { experience, chestRanks } = HEROES;
    expect(broken({ experience: { ...experience, timesHuman: 2 } })).toBe(false);
    expect(broken({ experience: { ...experience, timesLeviathan: 1 } })).toBe(false);
    expect(broken({ experience: { ...experience, evenForcePercent: 0 } })).toBe(false);
    expect(broken({ experience: { ...experience, maxOwnForcePercent: 0 } })).toBe(false);
    expect(broken({ movementPercent: 201 })).toBe(false);
    expect(broken({ devourLevelDivisor: HEROES.maxLevel })).toBe(false);
    const poor = { ...chestRanks.exceptional, amber: chestRanks.precious.amber };
    expect(broken({ chestRanks: { ...chestRanks, exceptional: poor } })).toBe(false);
    const cheap = { ...rarities.mythic, amberPerStar: rarities.legendary.amberPerStar };
    expect(broken({ rarities: { ...rarities, mythic: cheap } })).toBe(false);
    expect(HERO_RARITIES.map((one) => rarities[one].cells)).toEqual([10, 20, 40, 70, 100, 500]);
  });

  it("ouverts avec leur écran (ADR 0139) : les quatre ordres avec la maison des héros (ADR 0279)", () => {
    for (const type of ["openHeroChest", "assignHero", "starUpHero", "devourHero"] as const) {
      expect(UNOPENED_ORDERS).not.toContain(type);
    }
    expect(tierOf("openHeroChest")).toBe(elementTier("heroes"));
    expect(tierOf("assignHero")).toBe(elementTier("heroes"));
    expect(HEROES.growTier).toBe(4);
    expect(tierOf("starUpHero")).toBe(HEROES.growTier);
    expect(tierOf("devourHero")).toBe(HEROES.growTier);
  });

  it("les ordres des héros sont bornés par leur schéma", () => {
    const ok = (order: unknown) => OrderSchema.safeParse(order).success;
    expect(ok({ type: "openHeroChest", count: 1 })).toBe(true);
    expect(ok({ type: "openHeroChest", count: HEROES.openAtOnce + 1 })).toBe(false);
    expect(ok({ type: "openHeroChest", count: 0 })).toBe(false);
    expect(ok({ type: "assignHero", slot: "offense", hero: null })).toBe(true);
    expect(ok({ type: "assignHero", slot: "both", hero: "heros-limule" })).toBe(false);
    expect(ok({ type: "starUpHero", hero: "heros-dragon" })).toBe(false);
    expect(ok({ type: "starUpHero", hero: "heros-limule" })).toBe(true);
    expect(ok({ type: "levelUpHero", hero: "heros-limule" })).toBe(false);
    expect(ok({ type: "devourHero", eater: "heros-limule", eaten: "heros-ammonite" })).toBe(true);
    expect(ok({ type: "devourHero", eater: "heros-limule" })).toBe(false);
  });
});

describe("l'Emballeur, l'Estomac et les Jonctions retirés (ADR 0135, ADR 0201)", () => {
  it("aucun rang de cellules filles ne les demande", () => {
    for (const rank of BALANCE.troopRanks) {
      for (const id of rank.organelles) expect(RETIRED_ORGANELLES).not.toContain(id);
    }
    expect(RETIRED_ORGANELLES).toEqual(["golgi", "lysosome", "junctions"]);
  });
});
