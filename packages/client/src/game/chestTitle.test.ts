/**
 * Le titre du coffre qu'on ouvre dit d'où il vient. Sur la terre ferme, le coffre du Léviathan
 * porte son nom de terre, comme dans le stock (ADR 0115, décision 5).
 */
import { DAY_MS, createPlayer } from "@o27/core";
import type { PlayerState, RewardChest } from "@o27/core";
import { describe, expect, it } from "vitest";
import { chestTitle } from "./chestTitle";
import { translate } from "./text";

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 25 * DAY_MS;
const fr = (key: Parameters<typeof translate>[1]): string => translate("fr", key, false);

function chest(kind: RewardChest["kind"], level = 0): RewardChest {
  return { kind, at: NOW, level, sugar: 0, bricks: 0, proteins: 0, energy: 0, boosts: 0 };
}

function player(chests: RewardChest[], landed: boolean): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  return { ...base, chests, apex: landed ? { endsAt: NOW - DAY_MS, place: 3 } : null };
}

describe("le titre du coffre ouvert", () => {
  it("sous la mer, le coffre du Léviathan garde son nom", () => {
    const state = player([chest("leviathan")], false);
    expect(chestTitle(state, { kind: "reward" }, fr)).toEqual({
      title: fr("chest.kind.leviathan"),
      tone: "leviathan",
    });
  });

  it("sur la terre ferme, il porte son nom de terre", () => {
    const state = player([chest("leviathan")], true);
    const { title, tone } = chestTitle(state, { kind: "reward" }, fr);
    expect(title).toBe(fr("land.chest.kind.leviathan"));
    expect(title).not.toBe(fr("chest.kind.leviathan"));
    expect(tone).toBe("leviathan");
  });

  it("un coffre de ligue dit toujours laquelle", () => {
    const state = player([chest("league", 2)], true);
    expect(chestTitle(state, { kind: "reward" }, fr).title).toBe("Coffre de ligue · Chasseur");
  });

  it("un coffre du concours dit le rang qui l'a gagné, même gagné avant (ADR 0259)", () => {
    const state = player([chest("contest", 9)], false);
    expect(chestTitle(state, { kind: "reward" }, fr)).toEqual({
      title: "Coffre du concours · rang\u00A09",
      tone: "contest",
    });
  });
});
