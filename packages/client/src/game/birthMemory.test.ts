import { describe, expect, it } from "vitest";
import { readLastBirth, saveLastBirth } from "./birthMemory";
import { LAST_BIRTH_KEY } from "./shelf";

function shelf(value?: string) {
  const data = new Map(value === undefined ? [] : [[LAST_BIRTH_KEY, value]]);
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, text: string) => {
      data.set(key, text);
    },
  };
}

describe("la dernière cellule fille qu'on a fait naître, retenue sur l'appareil", () => {
  it("se garde sous une clé versionnée et se relit", () => {
    const device = shelf();
    expect(saveLastBirth(device, "toxic")).toBe(true);
    expect(readLastBirth(device)).toBe("toxic");
    expect(LAST_BIRTH_KEY).toBe("o27.derniere-naissance.v1");
  });

  it("absente, abîmée, inconnue ou d'une autre forme : rien n'est retenu", () => {
    expect(readLastBirth(shelf())).toBeNull();
    for (const bad of ["{pas du json", '"licorne"', '"toString"', "3", '["toxic"]', "null"])
      expect(readLastBirth(shelf(bad))).toBeNull();
  });

  it("sans stockage, ou s'il refuse, rien ne casse", () => {
    const refusing = {
      getItem: () => {
        throw new Error("bloqué");
      },
      setItem: () => {
        throw new Error("plein");
      },
    };
    expect(readLastBirth(null)).toBeNull();
    expect(readLastBirth(refusing)).toBeNull();
    expect(saveLastBirth(null, "toxic")).toBe(false);
    expect(saveLastBirth(refusing, "toxic")).toBe(false);
  });
});
