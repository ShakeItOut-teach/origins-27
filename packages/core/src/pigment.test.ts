import { PIGMENT_HUES, PIGMENT_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  applyOrder,
  createPlayer,
  describeCreature,
  deserializeState,
  humanCard,
  serializeState,
} from "./index";
import { organismHue } from "./ocean";

const SEASON = 1_800_000_000_000;

describe("le pigment de la cellule (ADR 0075)", () => {
  it("une cellule qui vient de naître n'a pas de pigment : sa teinte vient de sa graine", () => {
    const born = createPlayer(7, SEASON, SEASON);
    expect(born.pigment).toBeNull();
    expect(humanCard(born).hue).toBe(organismHue(born.worldSeed, born.slot));
  });

  it("se choisit dès la naissance, gratuitement, et se change autant qu'on veut", () => {
    const born = createPlayer(7, SEASON, SEASON);
    const before = describeCreature(born);
    let state = born;
    for (const pigment of PIGMENT_IDS) {
      const chosen = applyOrder(state, { type: "choosePigment", pigment }, SEASON);
      if (!chosen.ok) throw new Error("pigment refusé");
      state = chosen.state;
      expect(state.pigment).toBe(pigment);
      expect(describeCreature(state).hue).toBe(PIGMENT_HUES[pigment]);
      expect(humanCard(state).hue).toBe(PIGMENT_HUES[pigment]);
      // Rien d'autre ne bouge : ni les ressources, ni les taches de la cellule.
      expect(state.resources).toEqual(born.resources);
      expect(describeCreature(state).pigmentSpots).toBe(before.pigmentSpots);
    }
  });

  it("se garde dans la sauvegarde", () => {
    const chosen = applyOrder(
      createPlayer(7, SEASON, SEASON),
      { type: "choosePigment", pigment: "madder" },
      SEASON,
    );
    if (!chosen.ok) throw new Error("pigment refusé");
    const back = deserializeState(serializeState(chosen.state));
    expect(back.pigment).toBe("madder");
    expect(back).toEqual(chosen.state);
  });

  it("chaque pigment a sa teinte, de 0 à 359, et deux pigments ne se confondent pas", () => {
    const hues = PIGMENT_IDS.map((id) => PIGMENT_HUES[id]);
    for (const hue of hues) {
      expect(Number.isInteger(hue) && hue >= 0 && hue < 360).toBe(true);
    }
    expect(new Set(hues).size).toBe(PIGMENT_IDS.length);
  });
});
