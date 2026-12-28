import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  SAVE_VERSION,
  advance,
  allianceTechLevel,
  allianceToday,
  deserializeState,
  serializeState,
  techThreshold,
} from "./index";
import { renumbered } from "./save-former.fixture";
import { SAVE_V40 } from "./saves-dons.fixture";
import { SAVE_V36 } from "./saves-heros.fixture";
import { SAVE_V39 } from "./saves-portrait.fixture";

const TODAY = '"donations":5,"donationCredits":260';

describe("l'exemple figé de la version 40 (B-20)", () => {
  it("se relit et se réécrit à l'identique, les crédits des dons du jour compris", () => {
    expect(SAVE_V40).toContain(TODAY);
    const state = deserializeState(SAVE_V40);
    expect(state.version).toBe(SAVE_VERSION);
    expect(allianceToday(state)).toMatchObject({ donations: 5, donationCredits: 260 });
    expect(serializeState(state)).toBe(renumbered(SAVE_V40, 40));
  });

  it("sans don du jour, rien n'est écrit, et se relit à zéro", () => {
    const state = deserializeState(SAVE_V40);
    if (state.alliance === null) throw new Error("alliance attendue");
    const none = { ...state, alliance: { ...state.alliance, donations: 0, donationCredits: 0 } };
    expect(serializeState(none)).not.toContain("donationCredits");
    expect(deserializeState(serializeState(none))).toEqual(none);
  });

  it("un compte abîmé est refusé, jamais remplacé en silence", () => {
    for (const bad of ["-1", "1.5", '"260"', "null"]) {
      const save = SAVE_V40.replace(TODAY, `"donations":5,"donationCredits":${bad}`);
      expect(save).not.toBe(SAVE_V40);
      expect(() => deserializeState(save), bad).toThrow(TypeError);
    }
  });
});

describe("une partie d'avant la version 41, sans les deux recherches de l'entraide", () => {
  it.each([
    ["36", SAVE_V36],
    ["40", SAVE_V40],
  ])("version %s : les lit au niveau zéro, sans toucher aux neuf autres", (_version, save) => {
    const { alliance } = JSON.parse(save) as { alliance: { tech: Record<string, number> } };
    expect(alliance.tech).not.toHaveProperty("donations");
    const state = deserializeState(save);
    expect(state.alliance?.tech).toEqual({ ...alliance.tech, donations: 0, helping: 0 });
    expect(deserializeState(serializeState(state))).toEqual(state);
  });

  it("si tout était au maximum, l'alliance repart vers la première des deux", () => {
    const save = JSON.parse(SAVE_V40) as { alliance: { tech: Record<string, number> } };
    const top = techThreshold(BALANCE.alliance.tech.maxLevel);
    const tech = Object.fromEntries(Object.keys(save.alliance.tech).map((id) => [id, top]));
    const full = JSON.stringify({
      ...save,
      alliance: { ...save.alliance, tech, recommended: null },
    });
    const state = deserializeState(full);
    expect(state.alliance?.recommended).toBe("donations");
    const later = advance(state, state.now + 86_400_000).state;
    expect(allianceTechLevel(later, "donations")).toBeGreaterThan(0);
    expect(allianceTechLevel(later, "network")).toBe(BALANCE.alliance.tech.maxLevel);
  });

  it("en version 41, une recherche absente ou inconnue est refusée", () => {
    const written = serializeState(deserializeState(SAVE_V40));
    for (const [good, bad] of [
      [',"helping":0', ""],
      ['"donations":0,"helping":0', '"donations":-1,"helping":0'],
      [/"recommended":"\w+"/, '"recommended":"sorcery"'],
    ] as const) {
      const broken = written.replace(good, bad);
      expect(broken).not.toBe(written);
      expect(() => deserializeState(broken)).toThrow(TypeError);
    }
  });
});

describe("une partie de la version 39, sans le compte du jour", () => {
  const former = SAVE_V39.replace('"donations":0', '"donations":7');

  it("retrouve, pour ses dons d'aujourd'hui, le moins qu'ils aient pu rapporter", () => {
    expect(former).not.toBe(SAVE_V39);
    const state = deserializeState(former);
    expect(allianceToday(state)).toMatchObject({
      donations: 7,
      donationCredits: 7 * BALANCE.alliance.donation.points,
    });
    expect(allianceToday(deserializeState(SAVE_V39)).donationCredits).toBe(0);
  });

  it("un compte écrit sous un numéro d'avant n'est pas cru, et la veille ne compte pas", () => {
    const odd = former.replace('"donations":7', '"donations":7,"donationCredits":9999');
    expect(deserializeState(odd)).toEqual(deserializeState(former));
    const state = deserializeState(former);
    const tomorrow = advance(state, state.now + 86_400_000).state;
    expect(allianceToday(tomorrow).donationCredits).toBe(0);
  });
});
