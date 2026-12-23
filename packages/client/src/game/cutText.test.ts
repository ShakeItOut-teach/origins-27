import { createPlayer, DAY_MS } from "@o27/core";
import { describe, expect, it } from "vitest";
import { cutCellLook } from "./cutCell";
import { partyOf } from "@o27/core";
import { bubbleVoice, fightStatus, guardText, troopList, tripLine } from "./cutText";
import { signed } from "./facts";
import type { CutTrip } from "./cutTrips";
import { washColor } from "./pigment";
import { formatCount } from "./text";

/** Les mots de la carte (ADR 0143) : une icône et un chiffre à l'écran, la phrase à voix haute. */
const trip = (phase: CutTrip["phase"], leftMs: number): CutTrip => ({
  kind: "hunt",
  target: "p:1",
  phase,
  reach: 0.5,
  leftMs,
  troops: [],
  resource: null,
});

describe("le minuteur d'une sortie", () => {
  it("à l'aller : l'icône de l'aller, le temps, et la phrase qui le dit", () => {
    const line = tripLine(trip("out", 90_000), "fr");
    expect(line.icon).toBe("approach");
    expect(line.text).not.toBe("");
    expect(line.voice).toContain(line.text);
    expect(line.voice).not.toMatch(/[{}]/);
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
    expect(fightStatus("fr", true, false, 60_000)).toMatch(/^.+ · .+$/);
    expect(fightStatus("en", false, true, 60_000)).not.toMatch(/[{}]/);
  });

  it("les cellules vues : les sortes présentes seulement, chacune avec son nombre", () => {
    const troops = { ...partyOf(), hunter: 12 };
    expect(troopList("fr", troops)).toMatch(/^12 \S+/);
    expect(troopList("fr", partyOf())).toBe("");
  });

  it("un grand effectif s'écrit avec l'espace des milliers de la langue", () => {
    const troops = { ...partyOf(), hunter: 12_000 };
    expect(troopList("fr", troops).startsWith(formatCount(12_000, "fr"))).toBe(true);
    expect(troopList("en", troops)).toMatch(/^12,000 /);
  });
});

describe("votre cellule sur la carte", () => {
  const SEASON = 1_800_000_000_000;
  const base = createPlayer(7, SEASON, SEASON + 5 * DAY_MS, { worldSeed: 27, slot: 4 });

  it("prend votre pigment, ou à défaut le plus proche de sa teinte", () => {
    const own = cutCellLook({ ...base, pigment: "cobalt" });
    expect(own).toMatchObject({ "--cell-wash": washColor("cobalt") });
    const guessed = cutCellLook({ ...base, pigment: null });
    expect(String(Object.values(guessed)[0])).not.toBe("");
    expect(Object.keys(guessed)).toEqual(["--cell-wash", "--cell-edge"]);
  });
});
