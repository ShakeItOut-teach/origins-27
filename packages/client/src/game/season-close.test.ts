// La fermeture de la saison à l'écran (R-139, tâche A5) : le compte à rebours n'apparaît que le
// dernier jour, l'écran de fermeture qu'à la fermeture, et la ligne des choix dit pourquoi.
import { createPlayer, DAY_MS, seasonEndsAt } from "@o27/core";
import { SEASON_DAYS } from "@o27/data";
import { describe, expect, it } from "vitest";
import type { ClosedSpecies } from "./podium";
import { choicesLine, closingCountdown, podiumPending, seasonClosed } from "./season-close";

const START = 1_000_000;
const at = (now: number) => ({ ...createPlayer(1, START, START), now });
const END = seasonEndsAt(at(START));
const hour = () => "21:10";

describe("le compte à rebours de la fermeture", () => {
  it("n'existe pas avant le dernier jour", () => {
    expect(closingCountdown(at(END - DAY_MS - 1), "fr", hour)).toBeNull();
    expect(closingCountdown(at(START), "fr", hour)).toBeNull();
  });

  it("dit l'heure et le temps qui reste, le dernier jour", () => {
    const lastDay = START + (SEASON_DAYS - 1) * DAY_MS;
    expect(closingCountdown(at(lastDay + 5 * 3_600_000), "fr", hour)).toBe(
      "Fermeture à 21:10, dans 19 h 00",
    );
    expect(closingCountdown(at(END - 8 * 60_000), "en", hour)).toBe("Closes at 21:10, in 8 min");
  });

  it("s'efface à la fermeture : l'écran de fermeture prend la place", () => {
    expect(closingCountdown(at(END), "fr", hour)).toBeNull();
    expect(seasonClosed(at(END - 1))).toBe(false);
    expect(seasonClosed(at(END))).toBe(true);
  });

  it("donne l'heure de l'appareil par défaut", () => {
    expect(closingCountdown(at(END - 60_000), "fr")).toMatch(/^Fermeture à .*\d.*, dans 1 min$/);
  });
});

const SPECIES: ClosedSpecies = {
  name: "Velox",
  banner: null,
  landed: true,
  landedDay: 22,
  lineage: "dromaeosaur",
  families: [
    { family: "predation", genes: 5 },
    { family: "mobility", genes: 3 },
  ],
  mutations: [],
  zone: 4,
  nucleus: 3,
  power: 900,
  cell: 400,
  kills: 2,
};

describe("la ligne des choix", () => {
  it("dit les familles de gènes les plus fortes, puis la lignée", () => {
    expect(choicesLine(SPECIES, "fr")).toBe(
      "Prédation, 5 gènes ; puis Mobilité, 3 gènes → Dromaéosaure",
    );
  });

  it("restée dans l'eau, elle ne nomme pas de lignée", () => {
    const aquatic = { ...SPECIES, landed: false, families: [] };
    expect(choicesLine(aquatic, "fr")).toBe("restée dans l’eau");
    expect(choicesLine({ ...aquatic, families: SPECIES.families.slice(0, 1) }, "fr")).toBe(
      "Prédation, 5 gènes → restée dans l’eau",
    );
  });
});

describe("redemander le podium", () => {
  const podium = { players: [], banners: [], firsts: [], apex: [], lineages: [] };
  const mine = { world: 1, worldRank: 2, seasonRank: 5, species: SPECIES };

  it("tant qu'il se compte, ou sans réponse", () => {
    expect(podiumPending(null)).toBe(true);
    expect(podiumPending({ podium: null, mine })).toBe(true);
  });

  it("tant que le rang du joueur se compte", () => {
    expect(podiumPending({ podium, mine: { ...mine, seasonRank: null } })).toBe(true);
    expect(podiumPending({ podium, mine: { ...mine, worldRank: null } })).toBe(true);
  });

  it("plus quand tout est compté, ou que le joueur n'a pas de partie figée", () => {
    expect(podiumPending({ podium, mine })).toBe(false);
    expect(podiumPending({ podium, mine: null })).toBe(false);
  });
});
