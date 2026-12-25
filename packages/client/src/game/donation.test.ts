import {
  DAY_MS,
  MICRO,
  advance,
  allianceView,
  createPlayer,
  partyOf,
  techLevel,
  techThreshold,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { ALLIANCE_TECH_IDS, BALANCE, STAT_NAME_KEYS } from "@o27/data";
import type { AllianceTechId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { chooseTech, donationLegend, gainFacts, gaugeParts, techGauge } from "./donation";
import { line } from "./facts";
import { STAT_ICONS } from "./statFacts";
import { translate } from "./text";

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

  it("un entretien plus court se dit en sucre économisé, jamais en hausse d'entretien", () => {
    const state = member();
    const none = { ...state, troops: partyOf() };
    for (const [lang, saved, upkeep] of [
      ["fr", "ATP économisé sur l’entretien", "Entretien des cellules filles"],
      ["en", "ATP saved on upkeep", "Daughter cell upkeep"],
    ] as const) {
      const [fact] = gainFacts(state, "sharedUpkeep", 3, lang);
      expect(fact?.label).toMatch(new RegExp(`^${saved}\\s?: \\+\\d+/h$`));
      expect(fact?.parts[0]?.icon).toEqual({ kind: "line", name: "sugar" });
      expect(
        donationLegend(state, "sharedUpkeep", lang).find(({ id }) => id === "sugar")?.text,
      ).toBe(saved);
      const [repli] = gainFacts(none, "sharedUpkeep", 3, lang);
      expect(repli?.label).toMatch(new RegExp(`^${upkeep}\\s?: −9\\s?%$`));
      expect(repli?.parts[0]?.icon).toEqual({ kind: "line", name: "upkeep" });
      expect(donationLegend(none, "sharedUpkeep", lang).map(({ id }) => id)).toContain("upkeep");
      expect(donationLegend(none, "sharedUpkeep", lang)).toContainEqual(
        expect.objectContaining({ id: "sugar", text: translate(lang, "resource.sugar") }),
      );
    }
  });

  it("des trajets déjà au plus court ne gagnent rien, et le panneau le dit", () => {
    const base = member();
    const state = { ...base, organelles: { ...base.organelles, cilia: 19 } };
    for (const lang of ["fr", "en"] as const)
      expect(gainFacts(state, "currents", 3, lang).map(({ parts }) => parts[0]?.text)).toEqual([
        "0 min/h",
      ]);
  });

  it("deux niveaux de chantiers communs disent deux gains, à la décimale", () => {
    const base = member();
    const state: PlayerState = {
      ...base,
      organelles: { ...base.organelles, nucleus: 13 },
      evolutions: { ...base.evolutions, repair: 9 },
      mutations: ["quickDivision"],
    };
    const said = (level: number, lang: "fr" | "en") =>
      gainFacts(state, "worksites", level, lang)[0]?.parts[0]?.text;
    expect([1, 2, 5].map((level) => said(level, "fr"))).toEqual([
      "−0,6 min/h",
      "−1,2 min/h",
      "−4,2 min/h",
    ]);
    expect(said(1, "en")).toBe("−0.6 min/h");
  });

  it("le butin porté a l'icône qu'il a partout", () => {
    const [fact] = gainFacts(member(), "looting", 3, "fr");
    expect(fact?.parts.map(({ icon }) => icon)).toEqual(STAT_ICONS.carry.map(line));
    expect(fact?.label).toContain(translate("fr", STAT_NAME_KEYS.carry));
  });
});

describe("les deux recherches de l'entraide", () => {
  it.each([
    ["fr", "Dons\u00A0: +6/jour", "Temps gagné par l’aide d’un allié\u00A0: +6\u00A0%"],
    ["en", "Donations: +6/day", "Time saved by an ally’s help: +6%"],
  ] as const)("%s : des dons par jour, et une part d'aide", (lang, donations, help) => {
    const state = member();
    const [more] = gainFacts(state, "donations", 3, lang);
    expect(more?.label).toBe(donations);
    expect(more?.parts[0]?.icon).toEqual(line("give"));
    const [faster] = gainFacts(state, "helping", 3, lang);
    expect(faster?.label).toBe(help);
    expect(faster?.parts[0]?.icon).toEqual(line("aid"));
  });

  it("la légende dit les deux sens du même dessin : les dons restants, et ceux gagnés", () => {
    const give = (tech: AllianceTechId, lang: "fr" | "en") =>
      donationLegend(member(), tech, lang).filter(({ id }) => id === "give");
    for (const lang of ["fr", "en"] as const) {
      expect(give("donations", lang)).toHaveLength(1);
      expect(give("donations", lang)[0]?.text).toBe(translate(lang, "alliance.give.leftAndMore"));
      expect(give("helping", lang)[0]?.text).toBe(translate(lang, "alliance.give.leftToday"));
    }
  });
});

describe("la recherche choisie et le nombre de dons", () => {
  it("changer de recherche remet le curseur à un ; retoucher la même le garde", () => {
    const many = { tech: "network", count: 17 } as const;
    expect(chooseTech(null, "network")).toEqual({ tech: "network", count: 1 });
    expect(chooseTech(many, "pack")).toEqual({ tech: "pack", count: 1 });
    expect(chooseTech(many, "network")).toBe(many);
  });
});

describe("la légende du panneau", () => {
  const ids = (state: PlayerState, tech: AllianceTechId): string[] =>
    donationLegend(state, tech, "fr").map((entry) => entry.id);

  it("nomme toutes les icônes montrées, et le « ×1,5 » seulement sur la conseillée", () => {
    const base = member();
    const advised = allianceView(base)?.recommended;
    for (const state of [base, { ...base, troops: partyOf() }]) {
      for (const tech of ALLIANCE_TECH_IDS) {
        const level = Math.max(1, techLevel(allianceView(state)?.tech[tech] ?? 0));
        const shown = gainFacts(state, tech, level, "fr").flatMap(({ parts }) =>
          parts.flatMap(({ icon }) => (icon?.kind === "line" ? [icon.name] : [])),
        );
        const wanted = new Set([...shown, "sugar", "bricks", "credits", "techs", "give"]);
        if (tech === advised) wanted.add("advised");
        expect(new Set(ids(state, tech)), tech).toEqual(wanted);
      }
    }
  });

  it("dit ce que rapporte la conseillée, avec les vrais points, et de quel temps il s'agit", () => {
    const state = member();
    const advised = allianceView(state)?.recommended ?? "network";
    const last = (lang: "fr" | "en") => donationLegend(state, advised, lang).at(-1);
    expect(last("fr")).toMatchObject({ id: "advised", mark: "×1,5" });
    expect(last("fr")?.text).toContain("60 points, au lieu de 40");
    expect(last("en")?.mark).toBe("×1.5");
    const timeOf = (tech: AllianceTechId) =>
      donationLegend(state, tech, "fr").find(({ id }) => id === "time")?.text;
    expect(timeOf("worksites")).toContain("chantier");
    expect(timeOf("currents")).toContain("trajet");
  });

  it("l'icône pour conseiller n'est pas celle du rang", () => {
    const base = member();
    const points = BALANCE.alliance.officerPoints;
    const state: PlayerState = {
      ...base,
      alliance: base.alliance === null ? null : { ...base.alliance, points },
    };
    const other = ALLIANCE_TECH_IDS.find((tech) => tech !== allianceView(state)?.recommended);
    const seen = ids(state, other ?? "network");
    expect(seen).toContain("advise");
    expect(seen).not.toContain("officer");
  });
});
