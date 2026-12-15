// Ce qui est entré au tournoi avec l'APEX, figé à la fermeture (ADR 0116 ; spécification du
// tournoi, partie 11) : relu champ par champ, sans rien croire sur parole (règle C-01).
import { describe, expect, it } from "vitest";
import { readApexArmy } from "./tournament-army";
import { ARMY } from "./tournament.fixture";

describe("ce qui est entré au tournoi", () => {
  it("la lignée, les cellules filles par sorte, et le compagnon avec sa forme", () => {
    const army = readApexArmy(ARMY);
    expect(army?.lineage).toBe("ankylosaur");
    expect(army?.cells.map((cell) => cell.troop)).toEqual([
      "hunter",
      "armored",
      "toxic",
      "rotifer",
    ]);
    expect(army?.cells[0]).toEqual({ troop: "hunter", rank: 1, count: 1_200 });
    expect(army?.companion).toEqual({
      form: { stage: 2, family: "predation", second: null, pure: false },
    });
  });

  it("sans compagnon, ou un compagnon d'une entrée ancienne, sans forme", () => {
    expect(readApexArmy({ ...ARMY, companion: null })?.companion).toBeNull();
    expect(readApexArmy({ ...ARMY, companion: { form: null } })?.companion).toEqual({
      form: null,
    });
    expect(readApexArmy({ ...ARMY, cells: [] })?.cells).toEqual([]);
  });

  it("une valeur abîmée rend tout illisible : rien n'est dessiné à moitié", () => {
    const [first] = ARMY.cells;
    const broken = [
      null,
      "armée",
      { ...ARMY, lineage: "dragon" },
      { ...ARMY, cells: "beaucoup" },
      { ...ARMY, cells: [{ ...first, troop: "soldat" }] },
      { ...ARMY, cells: [{ ...first, count: 0 }] },
      { ...ARMY, cells: [{ ...first, count: -3 }] },
      { ...ARMY, cells: [{ ...first, rank: 0 }] },
      { ...ARMY, companion: "oui" },
      { ...ARMY, companion: { form: { stage: 3, family: null, second: null, pure: false } } },
      { ...ARMY, companion: { form: { stage: 1, family: "magie", second: null, pure: false } } },
      { ...ARMY, companion: { form: { stage: 2, family: "predation", second: null } } },
    ];
    for (const value of broken) expect(readApexArmy(value)).toBeNull();
  });
});
