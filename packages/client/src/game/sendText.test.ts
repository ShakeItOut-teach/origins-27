import { createPlayer } from "@o27/core";
import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import type { Fight } from "./targetForecast";
import { firstOdds, noProbeText, notEnoughText } from "./sendText";

describe("ce qui empêche, et le chemin (G-38)", () => {
  it("aucun groupe ne gagne : toutes ensemble n'y suffisent pas, et où en faire naître", () => {
    const text = notEnoughText({ known: "exact", value: 10 }, "fr");
    expect(text).toContain("Toutes vos cellules filles");
    expect(text).toContain("Centrosome");
    expect(text).not.toContain("{");
  });

  it("garde estimée : la phrase ne prétend pas savoir", () => {
    const sure = notEnoughText({ known: "exact", value: 10 }, "fr");
    const unsure = notEnoughText({ known: "range", low: 8, high: 12 }, "fr");
    expect(unsure).not.toBe(sure);
    expect(unsure).not.toContain("{");
  });

  it("garde estimée et rien à espionner : la phrase mène aux Récepteurs", () => {
    const range = { known: "range", low: 8, high: 12 } as const;
    expect(notEnoughText(range, "fr", true)).toContain("espionnez");
    for (const text of [notEnoughText(range, "fr"), notEnoughText(range, "fr", false)]) {
      expect(text).toContain("Récepteurs");
      expect(text).toContain("Centrosome");
      expect(text).not.toContain("espionnez");
    }
    expect(notEnoughText(range, "en")).toContain("Receptors");
  });

  it("garde inconnue d'un vrai joueur : espionner, ou monter les Récepteurs", () => {
    const none = { known: "none" } as const;
    expect(notEnoughText(none, "fr", true)).toContain("spionnez");
    expect(notEnoughText(none, "fr")).toContain("Récepteurs");
    for (const text of [notEnoughText(none, "fr", true), notEnoughText(none, "fr")]) {
      expect(text).not.toContain("cellules filles");
      expect(text).not.toContain("{");
    }
    expect(notEnoughText(none, "en")).toContain("Receptors");
  });

  it("plus de sonde : quand la prochaine sera prête", () => {
    const base = createPlayer(1, 0, 1000);
    const organelles = { ...base.organelles, receptor: 3 };
    const state = { ...base, organelles, spies: 0, spiesAt: 1000 };
    expect(BALANCE.rivals.spy.regenHours).toBe(2);
    expect(noProbeText({ ...state, now: 61_000 }, "fr")).toContain("1 h 59");
    expect(noProbeText(state, "fr")).not.toContain("{");
  });
});

describe("la première attaque, contre une garde estimée (ADR 0279)", () => {
  const born = createPlayer(7, 0, 1_000, { worldSeed: 27, slot: 4 });
  const fight = (low: number, high: number): Fight => ({
    force: () => 10,
    guard: { known: "range", low, high },
    wins: (force, guard) => force > guard,
    bubble: { percent: 0, force: () => 10 },
  });

  it("plus fort que le milieu de la fourchette : la fiche encourage au lieu de faire douter", () => {
    expect(firstOdds(born, fight(4, 10), "fr")).toContain("plus fortes");
    expect(firstOdds(born, fight(4, 10), "en")).toContain("stronger");
  });

  it("trop fort pour soi, ou plus la première : la phrase prudente reste", () => {
    expect(firstOdds(born, fight(9, 30), "fr")).toBeUndefined();
    expect(firstOdds({ ...born, firstRaidDone: true }, fight(4, 10), "fr")).toBeUndefined();
  });
});
