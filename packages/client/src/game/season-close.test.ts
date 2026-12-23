// La fermeture de la saison à l'écran (R-139, tâche A5) : le compte à rebours n'apparaît que le
// dernier jour, l'écran de fermeture qu'à la fermeture, et la ligne des choix dit pourquoi.
import { createPlayer, DAY_MS, seasonEndsAt } from "@o27/core";
import { SEASON_DAYS } from "@o27/data";
import { describe, expect, it } from "vitest";
import type { ClosedSpecies, PodiumBanner } from "./podium";
import {
  apexPlace,
  bannerLine,
  choicesLine,
  closingCountdown,
  frozenLevels,
  levelTag,
  organelleLevel,
  podiumPending,
  seasonClosed,
  speciesDetails,
  worldLine,
} from "./season-close";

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

describe("les lignes d'une espèce du podium", () => {
  it("le monde, avec la bannière s'il y en a une", () => {
    expect(worldLine(2, null, "fr")).toBe("Monde 2");
    expect(worldLine(2, "aby", "fr")).toBe("Monde 2 · Les Abyssaux");
  });

  it("la zone, le Noyau, et le jour de la sortie des eaux", () => {
    expect(speciesDetails(SPECIES, "fr")).toBe(
      "Terre ferme · Noyau 3 · sortie des eaux le jour 22",
    );
    expect(speciesDetails({ ...SPECIES, zone: 2, landedDay: null }, "en")).toBe(
      "Twilight zone · Nucleus 3",
    );
  });

  it("une alliance : son monde, ses humains, sa lignée la plus fréquente", () => {
    const banner: PodiumBanner = { banner: "aby", world: 1, humans: 12, lineage: null };
    expect(bannerLine(banner, "fr")).toBe("Monde 1 · 12 espèces humaines");
    expect(bannerLine({ ...banner, lineage: "dromaeosaur" }, "fr")).toBe(
      "Monde 1 · 12 espèces humaines · surtout Dromaéosaure",
    );
  });

  it("un APEX : sa lignée et les cellules adverses détruites", () => {
    expect(apexPlace("dromaeosaur", 2, "fr")).toBe("Dromaéosaure · 2 cellules adverses détruites");
    expect(apexPlace("dromaeosaur", 2, "en")).toBe("Dromaeosaur · 2 enemy cells destroyed");
  });
});

describe("les niveaux de la cellule figée", () => {
  it("au palier 0, aucune étiquette, même avec le Noyau au niveau 1 : le jeu n'en montrait pas", () => {
    const fresh = at(END);
    expect(fresh.tier).toBe(0);
    expect(fresh.organelles.nucleus).toBe(1);
    expect(frozenLevels(fresh)).toEqual([]);
  });

  it("dès le palier 1, les organites construits", () => {
    const built = { ...at(END), tier: 1 };
    const state = { ...built, organelles: { ...built.organelles, mitochondrion: 2 } };
    expect(frozenLevels(state)).toEqual(["mitochondrion", "nucleus", "symbiosome"]);
  });

  it("ni l'Emballeur ni l'Estomac, retirés, même déjà bâtis (ADR 0135)", () => {
    const built = { ...at(END), tier: 9 };
    const state = { ...built, organelles: { ...built.organelles, golgi: 4, lysosome: 3 } };
    expect(frozenLevels(state)).toEqual(["nucleus", "symbiosome"]);
  });

  it("le chiffre seul sur un organite, « Niv. » sur le Noyau, comme en jeu", () => {
    expect(levelTag("mitochondrion", 3, "fr")).toBe("3");
    expect(levelTag("nucleus", 4, "fr")).toBe("Niv. 4");
    expect(levelTag("nucleus", 4, "en")).toBe("Lv. 4");
  });

  it("le lecteur d'écran dit le nom et le niveau", () => {
    expect(organelleLevel("mitochondrion", 3, "fr")).toBe("Mitochondrie, niveau 3");
  });
});

describe("faut-il redemander le podium", () => {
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
