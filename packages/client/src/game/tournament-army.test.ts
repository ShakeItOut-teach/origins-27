// Ce qui est entré au tournoi avec l'APEX, figé à la fermeture (ADR 0116 ; spécification du
// tournoi, partie 11) : relu champ par champ, sans rien croire sur parole (règle C-01).
import { describe, expect, it } from "vitest";
import { readApexArmy } from "./tournament-army";
import { ARMY } from "./tournament.fixture";

describe("ce qui est entré au tournoi", () => {
  it("la lignée, les cellules filles par sorte, et le héros", () => {
    const army = readApexArmy(ARMY);
    expect(army?.lineage).toBe("ankylosaur");
    expect(army?.cells.map((cell) => cell.troop)).toEqual([
      "hunter",
      "armored",
      "toxic",
      "rotifer",
    ]);
    expect(army?.cells[0]).toEqual({ troop: "hunter", rank: 1, count: 1_200 });
    expect(army?.hero).toEqual({ id: "heros-megalodon" });
  });

  it("sans héros, ou un héros d'une entrée ancienne, sans nom", () => {
    expect(readApexArmy({ ...ARMY, hero: null })?.hero).toBeNull();
    expect(readApexArmy({ ...ARMY, hero: { id: null } })?.hero).toEqual({ id: null });
    expect(readApexArmy({ ...ARMY, cells: [] })?.cells).toEqual([]);
  });

  it("la réponse d'un serveur d'avant, qui parle encore d'un compagnon, se lit (C-16)", () => {
    const { lineage, cells } = ARMY;
    const former = { lineage, cells, companion: { form: null } };
    expect(readApexArmy(former)?.hero).toEqual({ id: null });
    expect(readApexArmy({ ...former, companion: null })?.hero).toBeNull();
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
      { ...ARMY, hero: "oui" },
      { ...ARMY, hero: { id: "licorne" } },
      { ...ARMY, hero: {} },
    ];
    for (const value of broken) expect(readApexArmy(value)).toBeNull();
  });
});
