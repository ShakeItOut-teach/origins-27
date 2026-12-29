import { HEROES } from "@o27/data";
import { describe, expect, it } from "vitest";
import { SAVE_VERSION, applyOrder, deserializeState, serializeState } from "./index";
import { renumbered, inThisVersion, withDuration, withoutCounter } from "./save-former.fixture";
import { SAVE_V43 } from "./saves-centiemes.fixture";
import { SAVE_V35_FED, SAVE_V36, SAVE_V37, SAVE_V38 } from "./saves-heros.fixture";
import { SAVE_V42 } from "./saves-spliceosome.fixture";

type Raw = Record<string, unknown>;

interface FormerHero {
  readonly level: number;
  readonly stars: number;
  readonly absorbed: number;
}

const parsed = (save: string): Raw => JSON.parse(save) as Raw;
const without = (raw: Raw, ...keys: readonly string[]): Raw =>
  Object.fromEntries(Object.entries(raw).filter(([key]) => !keys.includes(key)));
const formerHeroes = () =>
  parsed(SAVE_V35_FED).heroes as {
    readonly amber: number;
    readonly owned: Readonly<Record<string, FormerHero>>;
  };

describe("les héros d'une partie de la version 35 (ADR 0173, B-20)", () => {
  it("la force prise aux héros dévorés devient des niveaux, arrondis en faveur du joueur", () => {
    const { owned } = deserializeState(SAVE_V35_FED).heroes;
    expect(owned["heros-ammonite"]).toEqual({ level: 4, stars: 5, experience: 0 });
    expect(owned["heros-limule"]).toEqual({ level: 3 + 3, stars: 1, experience: 0 });
    expect(owned["heros-mosasaure"]).toEqual({ level: 6 + 22, stars: 2, experience: 0 });
  });

  it("au plus haut niveau, ce qui dépasse revient en ambre", () => {
    const { owned, amber } = deserializeState(SAVE_V35_FED).heroes;
    expect(owned["heros-megalodon"]).toEqual({ level: HEROES.maxLevel, stars: 0, experience: 0 });
    expect(amber).toBe(formerHeroes().amber + 2 * (60 - 18));
  });

  it("personne ne perd un niveau, une étoile, de l'ambre, des essences ni un héros", () => {
    const before = formerHeroes();
    const after = deserializeState(SAVE_V35_FED).heroes;
    expect(Object.keys(after.owned).sort()).toEqual(Object.keys(before.owned).sort());
    for (const [hero, former] of Object.entries(before.owned)) {
      const now = Object.entries(after.owned).find(([id]) => id === hero)?.[1];
      expect(now?.level, hero).toBeGreaterThanOrEqual(former.level);
      expect(now?.stars, hero).toBe(former.stars);
    }
    expect(after.amber).toBeGreaterThanOrEqual(before.amber);
    expect(after).toMatchObject(
      without(parsed(SAVE_V35_FED).heroes as Raw, "amber", "owned", "sinceGuaranteed"),
    );
  });

  it("rien d'autre ne change, et la partie se réécrit dans la version neuve", () => {
    const before = parsed(SAVE_V35_FED);
    const after = parsed(serializeState(deserializeState(SAVE_V35_FED)));
    expect([before.version, after.version]).toEqual([35, SAVE_VERSION]);
    const former = parsed(
      withDuration(inThisVersion(SAVE_V35_FED), deserializeState(SAVE_V35_FED)),
    );
    expect(without(after, "heroes", "version")).toEqual(without(former, "heroes", "version"));
  });

  it("une force absorbée abîmée est refusée", () => {
    for (const absorbed of [-1, 1.5, "12", undefined]) {
      const save = parsed(SAVE_V35_FED);
      const broken = {
        ...save,
        heroes: {
          ...(save.heroes as Raw),
          offense: null,
          defense: null,
          owned: { "heros-limule": { level: 1, stars: 0, absorbed } },
        },
      };
      expect(() => deserializeState(JSON.stringify(broken))).toThrow(TypeError);
    }
  });
});

describe("l'exemple figé de la version 36", () => {
  it("ne change que de numéro et oublie le compteur du garanti, rien d'autre (ADR 0175, B-20)", () => {
    expect(parsed(SAVE_V36).version).toBe(36);
    expect(SAVE_V36).toContain('"sinceGuaranteed":2,');
    expect(SAVE_V36).toContain('"trained":{"hero":"heros-mosasaure","experience":');
    const written = serializeState(deserializeState(SAVE_V36));
    expect(written).toBe(renumbered(withoutCounter(SAVE_V36), 36, deserializeState(SAVE_V36)));
    expect(written).not.toContain("sinceGuaranteed");
  });

  it("même sans compteur ou avec un compteur abîmé, la partie se relit pareil", () => {
    const read = deserializeState(SAVE_V36);
    for (const counter of ["", '"sinceGuaranteed":-1,', '"sinceGuaranteed":"deux",']) {
      expect(deserializeState(SAVE_V36.replace('"sinceGuaranteed":2,', counter))).toEqual(read);
    }
  });

  it("le jour du dernier Léviathan qui a appris se garde ; absent, il est vide ; abîmé, il est refusé", () => {
    expect(deserializeState(SAVE_V36).heroes.leviathanDay).toBeUndefined();
    const on = (leviathanDay: unknown): string => {
      const save = parsed(SAVE_V36);
      return JSON.stringify({ ...save, heroes: { ...(save.heroes as Raw), leviathanDay } });
    };
    const read = deserializeState(on(10));
    expect(read.heroes.leviathanDay).toBe(10);
    expect(deserializeState(serializeState(read)).heroes.leviathanDay).toBe(10);
    for (const bad of [-1, 1.5, "10"]) expect(() => deserializeState(on(bad))).toThrow(TypeError);
  });

  it("un rapport de la version 35 n'a ni expérience, ni niveau d'avant", () => {
    const { reports } = JSON.parse(SAVE_V36) as { reports: Record<string, unknown>[] };
    const told = reports.map((report) => ({ ...report, trained: undefined }));
    const former = JSON.stringify({ ...parsed(SAVE_V35_FED), reports: told });
    const read = deserializeState(former).reports;
    expect(read).toHaveLength(1);
    expect(read[0]).not.toHaveProperty("trained");
  });

  it("un gain abîmé dans un rapport est refusé", () => {
    const good = /"trained":\{"hero":"heros-mosasaure","experience":\d+,"level":\d+,"from":\d+\}/;
    for (const bad of [
      '"trained":7',
      '"trained":{"hero":"heros-dragon","experience":1,"level":1,"from":1}',
      '"trained":{"hero":"heros-mosasaure","experience":-1,"level":1,"from":1}',
      '"trained":{"hero":"heros-mosasaure","experience":1,"level":0,"from":0}',
      '"trained":{"hero":"heros-mosasaure","experience":1,"level":3}',
      '"trained":{"hero":"heros-mosasaure","experience":1,"level":3,"from":0}',
      '"trained":{"hero":"heros-mosasaure","experience":1,"level":3,"from":4}',
      '"trained":{"hero":"heros-mosasaure","experience":1,"level":3,"from":"2"}',
    ]) {
      const broken = SAVE_V36.replace(good, bad);
      expect(broken).not.toBe(SAVE_V36);
      expect(() => deserializeState(broken)).toThrow(TypeError);
    }
  });
});

describe("le garanti déjà promis à une partie d'avant la version 37 (ADR 0175)", () => {
  const LEGENDARY = HEROES.legendaryGuaranteed.every;
  const FORMER_EVERY = 100;

  function former(ordinary: number, since: unknown, version = 36): string {
    const save = parsed(SAVE_V36);
    const opened = HEROES.arrivalChests + ordinary;
    const heroes = { ...(save.heroes as Raw), arrival: 0, opened, sinceGuaranteed: since };
    return JSON.stringify({ ...save, version, heroes: { ...heroes, chests: 200 } });
  }

  function wholeChests(save: string, count: number): readonly (string | null)[] {
    let state = deserializeState(save);
    return Array.from({ length: count }, () => {
      state = deserializeState(serializeState(state));
      const step = applyOrder(state, { type: "openHeroChest", count: 1 }, state.now);
      if (!step.ok) throw new Error(step.error);
      state = step.state;
      const chest = step.events.find((event) => event.type === "heroChestOpened");
      if (chest?.type !== "heroChestOpened") throw new Error("coffre attendu");
      expect(chest.guaranteed).toBe(
        chest.cells === 0 && (state.heroes.opened - HEROES.arrivalChests) % LEGENDARY === 0,
      );
      return chest.cells === 0 ? HEROES.heroes[chest.hero].rarity : null;
    });
  }

  it("une partie de la version 36 à un coffre de son garanti le reçoit au coffre promis", () => {
    const [promised, ...next] = wholeChests(former(89, 99), 35);
    expect(["uncommon", "rare", "epic"]).toContain(promised);
    expect(["legendary", "mythic"]).toContain(next[9]);
    const between = next.filter((_, index) => index !== 9);
    expect(between).toHaveLength(33);
    expect(between.every((one) => one === null || one === "common")).toBe(true);
  });

  it("personne n'attend plus que le nombre de coffres que l'écran annonçait", () => {
    for (const ordinary of [0, 24, 25, 48, 49, 50, 74, 89, 99, 149]) {
      for (const since of [0, 50, 75, 76, 90, 98, 99, 100, 130]) {
        const told = Math.max(1, FORMER_EVERY - since);
        const due = (ordinary + told) % LEGENDARY === 0 ? told + 1 : told;
        const found = wholeChests(former(ordinary, since), due);
        const good = found.filter((one, index) => {
          const legendary = (ordinary + index + 1) % LEGENDARY === 0;
          return one !== null && one !== "common" && !legendary;
        });
        expect(good.length, `${String(ordinary)} coffres, ${String(since)}`).toBeGreaterThan(0);
      }
    }
  });

  it("le numéro promis ne se garde que s'il tombe avant le prochain garanti du 25e", () => {
    const promised = (ordinary: number, since: unknown, version?: number) =>
      deserializeState(former(ordinary, since, version)).heroes.promisedChest;
    expect(promised(89, 99)).toBe(90);
    expect(promised(49, 99)).toBe(51);
    expect(promised(50, 100)).toBe(51);
    expect(promised(24, 99)).toBeUndefined();
    expect(promised(89, 50)).toBeUndefined();
    expect(promised(89, 99, 37)).toBeUndefined();
    for (const broken of [undefined, -1, 1.5, "99"]) expect(promised(89, broken)).toBeUndefined();
  });

  it("les coffres d'arrivée pas encore ouverts : rien n'était promis à l'écran", () => {
    const save = parsed(SAVE_V36);
    const heroes = { ...(save.heroes as Raw), arrival: 1, opened: 99, sinceGuaranteed: 99 };
    expect(
      deserializeState(JSON.stringify({ ...save, heroes })).heroes.promisedChest,
    ).toBeUndefined();
  });

  it("en version 37, le numéro promis se réécrit à l'identique ; abîmé, il est refusé", () => {
    const written = serializeState(deserializeState(former(89, 99)));
    expect(written).toContain('"promisedChest":90,');
    expect(serializeState(deserializeState(written))).toBe(written);
    for (const bad of ["-1", "1.5", '"90"', "null"]) {
      const broken = written.replace('"promisedChest":90', `"promisedChest":${bad}`);
      expect(() => deserializeState(broken)).toThrow(TypeError);
    }
  });
});

describe("l'exemple figé de la version 37", () => {
  it("se relit et se réécrit à l'identique, l'expérience et le gain d'un rapport compris (B-20)", () => {
    expect(parsed(SAVE_V37).version).toBe(37);
    expect(SAVE_V37).toContain('"trained":{"hero":"heros-mosasaure","experience":');
    const written = serializeState(deserializeState(SAVE_V37));
    expect(written).toBe(renumbered(SAVE_V37, 37));
  });
});

describe("l'exemple figé de la version 38", () => {
  it("se relit et se réécrit à l'identique, le héros d'une chasse compris (B-20)", () => {
    expect(parsed(SAVE_V38).version).toBe(38);
    const state = deserializeState(SAVE_V38);
    expect(serializeState(state)).toBe(renumbered(SAVE_V38, 38));
    const [hunt] = state.sorties;
    expect(hunt).toMatchObject({ type: "hunt", hero: { hero: "heros-mosasaure" } });
    const [alone, led] = state.reports.map((report) => report.battle?.attacker);
    expect(alone).toMatchObject({ noHero: true });
    expect(alone).not.toHaveProperty("hero");
    expect(led).toMatchObject({ hero: { hero: "heros-mosasaure" } });
    expect(led).not.toHaveProperty("noHero");
  });
});

describe("l'exemple figé de la version 43 (B-20)", () => {
  const heroes = (save: string) => {
    const { sorties, reports } = deserializeState(save);
    const led = [...sorties, ...reports.map((report) => report.battle?.attacker)];
    return led.flatMap((one) => (one !== undefined && "hero" in one ? [one.hero] : []));
  };

  it("se relit et se réécrit en version 48, les centièmes d'un héros compris", () => {
    expect(parsed(SAVE_V43).version).toBe(43);
    const state = deserializeState(SAVE_V43);
    expect(serializeState(state)).toBe(renumbered(SAVE_V43, 43));
    expect(state.sorties).toMatchObject([
      { type: "hunt", hero: { hero: "heros-dunkleosteus", percent: 6, hundredths: 690 } },
      { type: "raid", hero: { hero: "heros-tiktaalik", percent: 3, hundredths: 380 } },
    ]);
    expect(state.reports[0]?.battle?.attacker.hero).toMatchObject({ percent: 6, hundredths: 690 });
  });

  it("une partie de la version 42 s'ouvre et garde ses entiers : aucun centième inventé", () => {
    expect(parsed(SAVE_V42).version).toBe(42);
    expect(serializeState(deserializeState(SAVE_V42))).toBe(renumbered(SAVE_V42, 42));
    const former = heroes(SAVE_V42);
    expect(former.length).toBeGreaterThan(0);
    for (const hero of former) expect(hero).not.toHaveProperty("hundredths");
  });
});
