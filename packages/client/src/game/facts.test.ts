import { DAY_MS, createPlayer, partyOf } from "@o27/core";
import type { Battle, PlayerState, Report } from "@o27/core";
import { describe, expect, it } from "vitest";
import { legendOf, line, sideShape } from "./facts";
import type { Fact, FactIcon } from "./facts";
import { harvestGroupHead, reportGains, reportHead, turnbackFact } from "./reportFacts";
import type { BattleReport } from "./reportText";
import { spyFacts } from "./spyText";
import type { Lang } from "./text";

/**
 * Les rapports en icônes et en chiffres (ADR 0146, G-60) : à l'écran, rien que des icônes, des
 * chiffres et des noms propres ; chaque phrase gardée pour les lecteurs d'écran ; chaque chiffre
 * d'avant encore là ; une légende qui nomme chaque icône vue, et aucune autre.
 */
const SEASON = 1_800_000_000_000;
const NOW = SEASON + 9 * DAY_MS;
const LIMULE = { hero: "heros-limule", level: 3, stars: 1, percent: 4 } as const;

const held: Battle = {
  mine: "defender",
  attacker: {
    troops: [{ troop: "hunter", count: 4, each: 12, strong: false, lost: 2 }],
    lines: [],
    total: 48,
    lossPercent: 30,
  },
  defender: {
    troops: [{ troop: "carrier", count: 3, each: 10, strong: false, lost: 1 }],
    lines: [
      { key: "wall", value: 13, percent: 0, level: 3 },
      { key: "defenseBonus", value: 11, percent: 4 },
    ],
    total: 54,
    lossPercent: 20,
    hero: LIMULE,
  },
  attackerWon: false,
  kind: null,
};

const raidLost: Battle = {
  mine: "attacker",
  attacker: {
    troops: [{ troop: "hunter", count: 3, each: 9, strong: false, lost: 2 }],
    lines: [],
    total: 27,
    lossPercent: 60,
  },
  defender: {
    troops: [],
    lines: [{ key: "guard", value: 40, percent: 0 }],
    total: 40,
    lossPercent: null,
  },
  attackerWon: false,
  kind: "aggressive",
};

function state(): PlayerState {
  return createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
}

function report(kind: Report["kind"], battle: Battle, extra: Partial<Report> = {}): BattleReport {
  const base = { at: NOW - 60_000, who: "o:12", sugar: 0, bricks: 0, proteins: 0, lost: 0 };
  return { ...base, kind, won: true, troops: 0, battle, ...extra };
}

const iconsOf = (fact: Fact): (FactIcon | undefined)[] => fact.parts.map((part) => part.icon);

/** Un chiffre, un signe, une unité courte : jamais un mot (G-60). */
const NUMBER = /^[+−]?[\d\s\u00A0\u202F.,×–]*(\u00A0?%|\s?(min|h|j|d)(\s\d{1,2}(\sh)?)?)?$/;

/** Le même rapport, sans ce que la sonde a vu : un espionnage déjoué. */
function failedSpy(seen: Report): Report {
  const rest: Report = { ...seen };
  delete (rest as { spy?: unknown }).spy;
  return rest;
}

function allFacts(lang: Lang): Fact[] {
  const spy: Report = {
    at: NOW - 60_000,
    who: "o:12",
    kind: "spy",
    won: true,
    sugar: 0,
    bricks: 0,
    proteins: 0,
    lost: 0,
    troops: 0,
    spy: {
      level: 9,
      defense: 31,
      total: 120_000_000,
      loot: { sugar: 40_000_000, bricks: 30_000_000, proteins: 5_000_000 },
      troops: partyOf({ hunter: 12, armored: 3 }),
      shieldUntil: NOW + 3_600_000,
    },
  };
  const raid = report("raid", raidLost, { won: false, troops: 2, lost: 3_000_000 });
  return [
    ...spyFacts(lang, spy),
    ...spyFacts(lang, { ...failedSpy(spy), won: false }),
    ...reportGains(lang, raid),
  ];
}

describe("les rapports en icônes (ADR 0146, G-60)", () => {
  it("à l'écran, que des chiffres : chaque mot est une icône, sauf les noms propres", () => {
    for (const lang of ["fr", "en"] as const) {
      for (const fact of allFacts(lang)) {
        for (const part of fact.parts) {
          if (part.text !== undefined) expect(part.text).toMatch(NUMBER);
        }
        expect(fact.label.length).toBeGreaterThan(0);
      }
    }
  });

  it("la protection vue par la sonde dit le temps qui restait, jamais moins", () => {
    const seen = (minutes: number): Fact | undefined =>
      spyFacts("fr", {
        ...report("spy", held),
        spy: { level: 11, shieldUntil: NOW - 60_000 + minutes * 60_000 },
      }).at(-1);
    expect(seen(119)?.parts).toEqual([
      { icon: { kind: "line", name: "protection" }, text: "1 h 59" },
    ]);
    expect(seen(50 * 60)?.parts[0]?.text).toBe("50 h");
    expect(seen(1499)?.parts[0]?.text).toBe("24 h 59");
    expect(seen(4319)?.parts[0]?.text).toBe("71 h 59");
    for (const minutes of [1, 59, 61, 119, 1439, 1441, 4319])
      expect(seen(minutes)?.parts[0]?.text).toMatch(NUMBER);
  });

  it("la contre-épreuve : un mot écrit à l'écran est refusé", () => {
    expect("Sa défense : 18").not.toMatch(NUMBER);
    expect("1 h avant").not.toMatch(NUMBER);
    expect("2 j encore 3 h").not.toMatch(NUMBER);
    for (const time of ["12 min", "1 h 59", "2 j 23 h", "2 d 2 h"]) expect(time).toMatch(NUMBER);
    expect("+12\u00A0%").toMatch(NUMBER);
  });

  it("l'espionnage : chaque chose vue à son icône ; déjoué, la sonde à −1", () => {
    const told = allFacts("fr").filter((fact) =>
      fact.parts.some((part) => part.icon?.kind === "line" && part.icon.name === "spy"),
    );
    expect(told.map((fact) => fact.parts[0])).toEqual([
      { icon: { kind: "line", name: "spy" }, level: 9 },
      { icon: { kind: "line", name: "spy" }, text: "−1" },
    ]);
    const troops = allFacts("fr").find((fact) => fact.label.startsWith("Cellules filles"));
    expect(iconsOf(troops ?? { label: "", parts: [] })).toEqual([
      { kind: "troop", id: "hunter" },
      { kind: "troop", id: "armored" },
    ]);
  });

  it("la liste : la sorte et l'issue en icônes, le nom ; une récolte sans issue ni nom", () => {
    const raid = report("raid", raidLost, { won: false });
    const head = reportHead("fr", state(), raid);
    expect(iconsOf(head)).toEqual([
      { kind: "line", name: "attack" },
      { kind: "line", name: "beaten" },
      undefined,
    ]);
    expect(head.label).toMatch(/^Attaque repoussée par /);
    const harvest = reportHead("fr", state(), { ...raid, kind: "harvest", won: true, who: "" });
    expect(harvest.parts).toEqual([{ icon: { kind: "line", name: "harvest" } }]);
    expect(harvestGroupHead("fr", 3).parts).toEqual([
      { icon: { kind: "line", name: "harvest" }, text: "3" },
    ]);
  });

  it("un demi-tour : rien de pris ; sa nuit, à l'icône de la protection", () => {
    const back: Report = { ...report("turnback", held), reason: "night" };
    expect(turnbackFact("fr", back)?.parts).toEqual([
      { icon: { kind: "line", name: "protection" } },
      { icon: { kind: "line", name: "loot" }, text: "0" },
    ]);
    expect(turnbackFact("fr", report("raid", held))).toBeNull();
  });
});

describe("un espionnage complet d'une cellule sans cellules filles", () => {
  it("montre l'icône des cellules filles et zéro, jamais une case vide", () => {
    const spied: Report = {
      ...report("spy", held),
      spy: { level: 9, troops: partyOf() },
    };
    const troops = spyFacts("fr", spied).at(-1);
    expect(troops?.parts).toEqual([{ icon: { kind: "line", name: "cells" }, text: "0" }]);
    expect(troops?.label).toBe("Cellules filles\u00A0: 0.");
  });
});

describe("le camp d'en face se dit par une forme que la légende nomme (G-57)", () => {
  it("le monde et les autres joueurs ont chacun leur forme et leur nom", () => {
    const names = legendOf("fr", [sideShape("pve"), sideShape("pvp")]).map((entry) => entry.text);
    expect(names).toEqual(["Le monde", "Les espèces humaines"]);
  });

  it("« puis » a son dessin à lui, distinct du chevron qui mène ailleurs (G-04)", () => {
    expect(legendOf("fr", [line("then")]).map((entry) => entry.id)).toEqual(["then"]);
  });
});
