import { describe, expect, it } from "vitest";
import { BALANCE } from "./balance";
import { HEROES } from "./heroes";
import { ORGANELLES } from "./organelles";
import type { OrderType } from "./ids";
import { BIRTH_ORGANELLES, elementTier, UNLOCKS } from "./unlocks";
import { enUpdates as en, frUpdates as fr, UPDATES, UpdatesSchema } from "./updates";
import type { UpdateId } from "./updates";

const NOTE_ORDERS: readonly (readonly [UpdateId, OrderType])[] = [
  ["lightRaids", "sendRaid"],
  ["lightHunts", "sendHunt"],
  ["offeredHour", "useBoost"],
  ["shortTrips", "sendExpedition"],
  ["steadyHarvest", "setAutoHarvest"],
  ["backDown", "descend"],
  ["oceanAbove", "moveCell"],
  ["threeMarches", "sendExpedition"],
  ["quickParty", "sendHunt"],
  ["lossCuts", "sendHunt"],
  ["heroStars", "starUpHero"],
  ["heroMeal", "devourHero"],
  ["heroGiant", "huntLeviathan"],
  ["earlyQueue", "unqueue"],
  ["genesPage", "chooseGenes"],
  ["evolutionPrice", "research"],
  ["strongerSooner", "researchRank"],
  ["bigTroop", "trainTroop"],
  ["readyBirths", "trainTroop"],
  ["levelButton", "upgrade"],
  ["levelGains", "upgrade"],
  ["ownPortrait", "choosePortrait"],
  ["clearGifts", "donate"],
  ["queueRow", "unqueue"],
  ["queueRunning", "unqueue"],
  ["swimmingCells", "sendHunt"],
  ["questChest", "claimQuest"],
  ["chestList", "openHeroChest"],
  ["goldDot", "openHeroChest"],
  ["rivalPortraits", "moveCell"],
  ["trueHome", "moveCell"],
  ["exposedCell", "moveCell"],
  ["returnFights", "sendRaid"],
  ["longerNight", "setNight"],
  ["fightEssences", "followHero"],
  ["raidRevenge", "sendRaid"],
  ["higherLevels", "upgrade"],
  ["steadyWorksite", "research"],
];

const orderTier = (order: OrderType) =>
  UNLOCKS.find((unlock) => unlock.orders.includes(order))?.tier;

describe("les notes de mise à jour (ADR 0100, point 8)", () => {
  it("la récompense de ligue dit que le dernier minuit ne donne rien", () => {
    expect(fr["update.leagueHours"]).toContain("sauf le dernier");
    expect(en["update.leagueHours"]).toContain("but the last");
  });

  it("le retour du téléphone : la note ne promet pas la sortie à tous (ADR 0269)", () => {
    expect(fr["update.phoneBack"]).toContain("une phrase vous prévient");
    expect(fr["update.phoneBack"]).not.toContain("un second retour quitte");
    expect(en["update.phoneBack"]).toContain("a message warns you");
    expect(en["update.phoneBack"]).not.toContain("a second back leaves");
  });

  it("les hauts niveaux : plus chers, parfois plus longs ; la file garde son prix (ADR 0250)", () => {
    expect(fr["update.higherLevels"]).toMatch(
      /coûte un peu plus.*peut prendre plus de temps.*le chantier en cours ne changent pas.*en file garde son prix, mais peut durer plus longtemps/,
    );
    expect(en["update.higherLevels"]).toMatch(
      /costs a little more.*can take more time.*the current worksite do not change.*queued worksite keeps its price, but can take longer/,
    );
  });

  it("le schéma refuse une date fausse, deux notes du même nom, et le désordre", () => {
    const note = { id: "stillMotion", date: "2026-12-14", shows: "cell" } as const;
    expect(UpdatesSchema.safeParse([note]).success).toBe(true);
    expect(UpdatesSchema.safeParse([{ ...note, date: "2026-02-30" }]).success).toBe(false);
    expect(UpdatesSchema.safeParse([{ ...note, date: "14/12/2026" }]).success).toBe(false);
    expect(UpdatesSchema.safeParse([{ ...note, shows: "nothing" }]).success).toBe(false);
    expect(UpdatesSchema.safeParse([note, note]).success).toBe(false);
    const older = { id: "vesicles", date: "2026-12-11", shows: "cell" } as const;
    expect(UpdatesSchema.safeParse([note, older]).success).toBe(true);
    expect(UpdatesSchema.safeParse([older, note]).success).toBe(false);
  });

  it("chaque note a son texte en français et en anglais", () => {
    const keys = UPDATES.map((note) => `update.${note.id}`);
    for (const key of keys) {
      expect(Object.hasOwn(fr, key) && Object.hasOwn(en, key)).toBe(true);
    }
  });

  it("aucun texte de note sans note : une note retirée emporte son texte", () => {
    const ids = new Set<string>(UPDATES.map((note) => note.id));
    const orphans = Object.keys(fr).filter((key) => !ids.has(key.slice("update.".length)));
    expect(orphans).toEqual([]);
  });

  it("une note ne nomme ni organite ni chiffre d'équilibrage (G-34, B-24)", () => {
    const texts = UPDATES.flatMap((note) => [fr[`update.${note.id}`], en[`update.${note.id}`]]);
    for (const text of texts)
      expect(text).not.toMatch(/\d|Centrosome|Pouponnière|Nursery|Noyau|Nucleus|réserve|store/i);
  });

  it("une note arrive au palier de l'ordre dont elle parle (F-03)", () => {
    const shows = new Map(UPDATES.map((note) => [note.id, note.shows]));
    for (const [id, order] of NOTE_ORDERS) {
      const shown = shows.get(id);
      expect(shown === undefined ? null : elementTier(shown), id).toBe(orderTier(order));
    }
  });

  it("les accélérateurs du concours se disent à leur palier, l'heure offerte dès qu'on bâtit (ADR 0236)", () => {
    for (const { id, shows } of UPDATES)
      if (/accélérateur/.test(fr[`update.${id}`]))
        expect(elementTier(shows), id).toBe(
          id === "offeredHour" ? orderTier("useBoost") : BALANCE.boost.tier,
        );
  });

  it("aucun nombre en lettres dans une note, dans les deux langues (B-24)", () => {
    for (const { id } of UPDATES) {
      for (const text of [fr[`update.${id}`], en[`update.${id}`]]) {
        const bare = text
          .replace(/tout, un tiers|all, a third|deux doigts|two fingers/g, "")
          .replace(/one more level|one by one|in one move|which one/g, "");
        expect(bare, id).not.toMatch(
          /\b(zéro|zero|un seul|deux|trois|quatre|cinq|dix|double|triple|moitié|tiers|one|two|three|four|five|ten|twice|half|third)\b/i,
        );
      }
    }
  });

  it("seules les premières cellules filles plus puissantes n'attendent pas de date (ADR 0200)", () => {
    const later = BALANCE.troopRanks.filter(({ organelles }) =>
      organelles.some((id) => ORGANELLES[id].tier > elementTier("rank2Troops")),
    );
    expect(later.map(({ rank }) => rank)).toEqual([3, 4]);
    expect(fr["update.strongerSooner"]).toContain(
      "Vos premières cellules filles plus puissantes n’attendent plus une date",
    );
    expect(en["update.strongerSooner"]).toContain(
      "Your first more powerful daughter cells no longer wait for a date",
    );
    expect(fr["update.rankResearch"]).not.toMatch(/date/);
    expect(en["update.rankResearch"]).not.toMatch(/date/);
  });

  it("la note « Finir » dit quand le bouton paraît, et « Accélérer » tant qu'il en reste (ADR 0219)", () => {
    expect(fr["update.quickFinish"]).toMatch(
      /^Quand vos accélérateurs suffisent, .*«\u00A0Finir\u00A0»\. Sinon, «\u00A0Accélérer\u00A0» .*, tant qu’il vous en reste\.$/,
    );
    expect(en["update.quickFinish"]).toMatch(
      /^When your boosters are enough, .*“Finish”\. Otherwise, “Speed up” .*, as long as you have some left\.$/,
    );
  });

  it("l'expérience gagnée contre une espèce humaine est dite comme un maximum (ADR 0173)", () => {
    expect(fr["update.heroHumans"]).toContain("jusqu’à {human} fois plus");
    expect(en["update.heroHumans"]).toContain("up to {human} times more");
  });

  it("la note du prix des évolutions dit plus de sucre et moins de briques (ADR 0161)", () => {
    expect(fr["update.evolutionPrice"]).toMatch(/plus de sucre.*moins de briques/);
    expect(en["update.evolutionPrice"]).toMatch(/more sugar.*fewer bricks/);
  });

  it("l'ambre et les espèces humaines ne se lisent pas avant leur palier (F-03)", () => {
    const first = (words: RegExp) =>
      Math.min(
        ...UPDATES.filter((note) => words.test(fr[`update.${note.id}`])).map((note) =>
          elementTier(note.shows),
        ),
      );
    expect(first(/ambre/)).toBe(HEROES.growTier);
    expect(first(/espèce humaine/)).toBe(BALANCE.rivals.versus.tier);
  });

  it("l'alliance, les prédateurs et les accélérateurs ne se lisent pas avant leur palier (F-03)", () => {
    const told = [
      [/alliance|allié|\bdons?\b/i, /alliance|\bally\b|allies|donat/i, elementTier("alliances")],
      [/prédateur/i, /predator/i, elementTier("predators")],
      [/accélér/i, /speed up|booster/i, orderTier("useBoost")],
      [/concours/i, /contest/i, elementTier("contest")],
      [/classement/i, /ranking/i, elementTier("ranking")],
      [/évolution/i, /evolution/i, elementTier("evolutions")],
    ] as const;
    for (const { id, shows } of UPDATES)
      for (const [french, english, tier] of told) {
        if (!french.test(fr[`update.${id}`]) && !english.test(en[`update.${id}`])) continue;
        expect(elementTier(shows), id).toBeGreaterThanOrEqual(tier ?? 0);
      }
  });

  it("le nouvel APEX n'est annoncé qu'à qui a la course (BP-04, F-03)", () => {
    const note = UPDATES.find((entry) => entry.id === "apexAllLevels");
    expect(note?.shows).toBe("apexRace");
    // Ce que gagne un APEX (ADR 0115) : annoncé à qui a la course, comme elle.
    expect(UPDATES.find((entry) => entry.id === "apexLand")?.shows).toBe("apexRace");
    expect(elementTier("apexRace")).toBe(BALANCE.apex.tier);
  });

  it("une note qui présente un organite le nomme par sa clé, jamais en dur (G-34)", () => {
    for (const note of UPDATES) {
      for (const text of [fr[`update.${note.id}`], en[`update.${note.id}`]]) {
        expect(text.includes("{organelle}"), note.id).toBe(note.organelle !== undefined);
      }
    }
  });

  it("une note ne présente pas un organite avant son palier (règle n° 1, F-03)", () => {
    for (const note of UPDATES) {
      if (note.organelle === undefined) continue;
      expect(ORGANELLES[note.organelle].tier, note.id).toBeLessThanOrEqual(elementTier(note.shows));
    }
  });

  it("les trois organites qui s'ouvrent après la naissance ont chacun leur note, à leur palier (ADR 0104, 0197)", () => {
    const arrivals = UPDATES.filter((note) => note.id.endsWith("Arrives"));
    expect(arrivals.map((note) => note.organelle)).toEqual(["spliceosome", "plasmid", "reticulum"]);
    for (const { id, shows, organelle } of arrivals) {
      const opens = organelle === undefined ? Number.NaN : ORGANELLES[organelle].tier;
      expect(elementTier(shows), id).toBe(Math.max(opens, elementTier("buildSlots")));
    }
  });

  it("aucune note n'annonce comme nouveau un organite né avec la cellule (ADR 0170)", () => {
    const announced = UPDATES.filter((note) => note.id.endsWith("Arrives"));
    expect(announced).not.toEqual([]);
    for (const { id, organelle } of announced)
      expect(organelle !== undefined && BIRTH_ORGANELLES.includes(organelle), id).toBe(false);
  });
});
