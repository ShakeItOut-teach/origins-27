import { createPlayer, DAY_MS } from "@o27/core";
import { describe, expect, it } from "vitest";
import { cellWash } from "./cutCell";
import { bubbleVoice, guardText, marchStatus, tripLine } from "./cutText";
import { signed } from "./facts";
import type { CutTrip } from "./cutTrips";
import { washColor } from "./pigment";
import { tripTo } from "./tripSwim.fixture";

const trip = (phase: CutTrip["phase"], leftMs: number): CutTrip =>
  tripTo("p:1", { phase, reach: 0.5, leftMs });

describe("le minuteur d'une sortie", () => {
  it("à l'aller : l'icône de l'aller, le temps, et la phrase qui le dit", () => {
    const line = tripLine(trip("out", 90_000), "fr");
    expect(line.icon).toBe("approach");
    expect(line.text).toBe("2 min");
    expect(line.voice).toContain("1 min 30");
    expect(line.voice).not.toMatch(/[{}]/);
  });

  it("sous la cible, une seule unité : jamais de secondes au-delà d’une minute", () => {
    for (const ms of [61_000, 27 * 60_000 + 15_000, 59 * 60_000])
      expect(tripLine(trip("back", ms), "fr").text).toMatch(/^\d+ min$/);
  });

  it("au combat : l'icône du combat, sans temps ; au retour, l'icône du retour", () => {
    expect(tripLine(trip("fight", 0), "fr")).toMatchObject({ icon: "clash", text: "" });
    expect(tripLine(trip("back", 30_000), "en").icon).toBe("homeward");
  });
});

describe("les chiffres signés et la garde", () => {
  it("le signe vient des textes : +12, −3, 0", () => {
    expect(signed("fr", 12)).toBe("+12");
    expect(signed("fr", -3)).toBe("−3");
    expect(signed("en", 0)).toBe("0");
  });

  it("une fourchette s'écrit avec le trait des textes", () => {
    expect(guardText({ known: "range", low: 120, high: 160 }, "fr")).toBe("120–160");
    expect(guardText({ known: "exact", value: 40 }, "fr")).toBe("40");
    expect(guardText({ known: "none" }, "fr")).toBe("");
  });

  it("la bulle à voix haute : son gain, et le verdict qu'elle donnerait", () => {
    const voice = bubbleVoice("+25 %", "win", "fr");
    expect(voice).toContain("bulle");
    expect(voice).toContain("+25 %");
    expect(bubbleVoice("+25%", "lose", "en")).not.toMatch(/[{}]/);
  });
});

describe("les lignes d'une fiche, assemblées par les textes", () => {
  it("une sortie : où elle en est, et son temps", () => {
    expect(marchStatus("fr", "fight", 60_000)).toMatch(/^.+ · .+$/);
    expect(marchStatus("en", "out", 60_000)).not.toMatch(/[{}]/);
  });
});

describe("votre cellule sur la carte", () => {
  it("la bulle d'une récolte prend le jeton du même lavis", () => {
    const state = { ...createPlayer(7, 0, DAY_MS), pigment: "cobalt" } as const;
    expect(cellWash(state)).toBe("--pigment-cobalt-wash");
    expect(washColor("cobalt")).toBe(`var(${cellWash(state)})`);
  });
});
