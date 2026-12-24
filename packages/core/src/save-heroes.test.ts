import { HEROES } from "@o27/data";
import { describe, expect, it } from "vitest";
import { deserializeState, serializeState } from "./index";
import { withoutCounter } from "./save-former.fixture";
import { SAVE_V35_FED, SAVE_V36, SAVE_V37 } from "./saves-heros.fixture";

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
    expect([before.version, after.version]).toEqual([35, 37]);
    expect(without(after, "heroes", "version")).toEqual(without(before, "heroes", "version"));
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
    expect(written).toBe(withoutCounter(SAVE_V36).replace('"version":36', '"version":37'));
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

describe("l'exemple figé de la version 37", () => {
  it("se relit et se réécrit à l'identique, l'expérience et le gain d'un rapport compris (B-20)", () => {
    expect(parsed(SAVE_V37).version).toBe(37);
    expect(SAVE_V37).toContain('"trained":{"hero":"heros-mosasaure","experience":');
    expect(serializeState(deserializeState(SAVE_V37))).toBe(SAVE_V37);
  });
});
