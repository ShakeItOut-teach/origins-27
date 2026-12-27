/**
 * Les caractères des organismes simulés (ADR 0073, décision 2) : pillard, défensif, paisible,
 * opportuniste. Tirés à part, ils ne déplacent aucun des tirages d'avant.
 */
import { BALANCE, RIVAL_CHARACTERS } from "@o27/data";
import type { RivalCharacter } from "@o27/data";
import { describe, expect, it } from "vitest";
import { characterAt } from "./character";
import { organismProfile, rivalStats, visibleRivals } from "./index";
import type { Rival } from "./index";

function rival(character: RivalCharacter): Rival {
  return {
    id: "o:1",
    name: "Moyen",
    hue: 0,
    kind: "soft",
    steps: 1,
    far: false,
    human: false,
    temper: 100,
    character,
    zone: 0,
    x: 0,
    y: 0,
    banner: null,
  };
}

describe("le caractère d'un organisme simulé", () => {
  it("ne dépend que de la graine du monde et de sa place", () => {
    for (const [column, row] of [
      [3, 4],
      [-7, 12],
      [200, 0x4f1b],
    ] as const) {
      expect(characterAt(27, column, row)).toBe(characterAt(27, column, row));
    }
    const first = visibleRivals(27, 4).map((entry) => entry.character);
    expect(visibleRivals(27, 4).map((entry) => entry.character)).toEqual(first);
  });

  it("chaque caractère existe, dans la part que lui donnent les données", () => {
    const counts = new Map<RivalCharacter, number>();
    const places = 4000;
    for (let slot = 0; slot < places; slot++) {
      const character = characterAt(1000 + (slot % 7), slot, 0x4f1b);
      counts.set(character, (counts.get(character) ?? 0) + 1);
    }
    const weights = BALANCE.rivals.characters;
    const total = RIVAL_CHARACTERS.reduce((sum, id) => sum + weights[id].weight, 0);
    for (const id of RIVAL_CHARACTERS) {
      const share = (counts.get(id) ?? 0) / places;
      expect(Math.abs(share - weights[id].weight / total)).toBeLessThan(0.04);
    }
  });

  it("ne déplace aucun tirage d'avant : teintes, sortes et tempéraments restent les mêmes", () => {
    // Relevés avant l'arrivée des caractères (07/12/2026), graine du monde 27, place 4.
    expect(
      visibleRivals(27, 4).map((entry) => [entry.id, entry.hue, entry.kind, entry.temper]),
    ).toEqual([
      ["r:0:1", 296, "fleeing", 116],
      ["r:-1:2", 266, "soft", 119],
      ["r:-2:1", 141, "aggressive", 72],
      ["r:-1:0", 287, "soft", 93],
      ["r:0:2", 350, "aggressive", 128],
      ["r:-2:2", 350, "fleeing", 97],
    ]);
    expect([3, 77, 412].map((slot) => organismProfile(27, slot))).toEqual([
      { name: { specimen: 4 }, hue: 221, temper: 88 },
      { name: { specimen: 78 }, hue: 107, temper: 90 },
      { name: { specimen: 413 }, hue: 326, temper: 121 },
    ]);
  });

  it("le pillard attaque fort et garde mal, le défensif l'inverse, le paisible est riche", () => {
    const day = 9;
    const of = (character: RivalCharacter) => rivalStats(rival(character), day);
    expect(of("raider").attack).toBeGreaterThan(of("opportunist").attack);
    expect(of("opportunist").attack).toBeGreaterThan(of("defender").attack);
    expect(of("defender").guard).toBeGreaterThan(of("opportunist").guard);
    expect(of("opportunist").guard).toBeGreaterThan(of("raider").guard);
    expect(of("peaceful").sugar).toBeGreaterThan(of("opportunist").sugar);
    expect(of("peaceful").attack).toBeLessThan(of("opportunist").attack);
  });
});
