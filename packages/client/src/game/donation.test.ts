import { DAY_MS, MICRO, advance, createPlayer, partyOf, techThreshold } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { ALLIANCE_TECH_IDS, BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import { flightPath } from "../ui/CreditFlight";
import { donationLegend, gainFacts, gaugeParts, techGauge } from "./donation";

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 10 * DAY_MS;

function member(): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  return advance(
    {
      ...base,
      tier: 9,
      organelles: { ...base.organelles, nucleus: 9, mitochondrion: 9, ribosome: 9, vacuole: 9 },
      troops: partyOf({ hunter: 300 }),
      resources: { sugar: 1000 * MICRO, bricks: 1000 * MICRO, proteins: 0 },
      shieldUntil: 0,
      nextRaidAt: NOW + 30 * DAY_MS,
    },
    NOW,
  ).state;
}

describe("la jauge d'une recherche", () => {
  it("compte les points du niveau en cours, et s'arrête au maximum", () => {
    expect(techGauge(techThreshold(2) + 80)).toEqual({
      level: 2,
      maxed: false,
      points: 80,
      need: techThreshold(3) - techThreshold(2),
    });
    const top = BALANCE.alliance.tech.maxLevel;
    expect(techGauge(techThreshold(top))).toMatchObject({ level: top, maxed: true });
  });

  it("montre ce que le don ajoute, sans déborder, puis ce qu'il vient d'ajouter", () => {
    const gauge = { level: 1, maxed: false, points: 200, need: 800 };
    expect(gaugeParts(gauge, 200)).toEqual({ full: 0.25, added: 0.25 });
    expect(gaugeParts(gauge, 5000)).toEqual({ full: 0.25, added: 0.75 });
    expect(gaugeParts(gauge, 0, 80)).toEqual({ full: 0.15, added: 0.1 });
    expect(gaugeParts(gauge, 0, 600)).toEqual({ full: 0, added: 0.25 });
  });
});

describe("ce qu'une recherche apporte, en icônes et en chiffres", () => {
  it("chaque recherche a au moins un fait, dit en entier à voix haute, dans les deux langues", () => {
    const state = member();
    for (const lang of ["fr", "en"] as const) {
      for (const tech of ALLIANCE_TECH_IDS) {
        const facts = gainFacts(state, tech, 3, lang);
        expect(facts.length, tech).toBeGreaterThan(0);
        for (const fact of facts) {
          expect(fact.label, tech).toMatch(/^[^{}]+:.*\d/);
          expect(fact.parts[0]?.text, tech).toMatch(/^[+−]\d/);
        }
        expect(new Set(facts.map((fact) => fact.label)).size, tech).toBe(facts.length);
      }
    }
  });

  it("la légende explique le temps gagné et la recherche conseillée, avec les vrais points", () => {
    const state = member();
    const ids = (tech: "network" | "worksites") =>
      donationLegend(state, tech, "fr").map((entry) => entry.id);
    expect(ids("network")).toEqual(["credits", "advised"]);
    expect(ids("worksites")).toEqual(["credits", "time", "advised"]);
    const [, advised] = donationLegend(state, "network", "fr");
    expect(advised?.mark).toBe("×1,5");
    expect(advised?.text).toContain("60 points, au lieu de 40");
    expect(donationLegend(state, "network", "en")[1]?.mark).toBe("×1.5");
  });
});

describe("les crédits qui volent", () => {
  const button = { left: 20, top: 700, width: 300, height: 48 };

  it("partent du bouton et finissent sur le compte des crédits", () => {
    const path = flightPath(button, { left: 240, top: 150, width: 60, height: 36 });
    expect(path).not.toBeNull();
    expect([(path?.x ?? 0) + (path?.dx ?? 0), (path?.y ?? 0) + (path?.dy ?? 0)]).toEqual([
      240, 150,
    ]);
  });

  it("rien ne vole vers un compte sorti de l'écran", () => {
    expect(flightPath(button, { left: 240, top: -40, width: 60, height: 36 })).toBeNull();
  });
});
