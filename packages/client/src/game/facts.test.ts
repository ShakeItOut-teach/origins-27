import { DAY_MS, createPlayer, partyOf, takeLosses } from "@o27/core";
import type { Battle, PlayerState, Report } from "@o27/core";
import { describe, expect, it } from "vitest";
import { battleDetail, detailIcons } from "./battleDetail";
import { factIcons, legendOf, line, sideShape } from "./facts";
import type { Fact, FactIcon } from "./facts";
import { harvestGroupHead, reportGains, reportHead, turnbackFact } from "./reportFacts";
import type { BattleReport } from "./reportText";
import { spyFacts } from "./spyText";
import { storyOf } from "./story";
import { storyFacts } from "./storyText";
import type { StoryStep } from "./story";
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

function facts(battle: Battle, kind: Report["kind"], step: StoryStep, lang: Lang = "fr"): Fact[] {
  const kept = report(kind, battle);
  return storyFacts(lang, state(), kept, storyOf(state(), kept, battle), step);
}

const shown = (fact: Fact): string[] =>
  fact.parts.flatMap((part) => [part.text, part.name].filter((text) => text !== undefined));
const iconsOf = (fact: Fact): (FactIcon | undefined)[] => fact.parts.map((part) => part.icon);

/** Un chiffre, un signe, une unité courte : jamais un mot (G-60). */
const NUMBER = /^[+−]?[\d\s\u00A0\u202F.,×–]*(\u00A0?%|\s?(min|h|j|d))?$/;

/** Le même rapport, sans ce que la sonde a vu : un espionnage déjoué. */
function failedSpy(seen: Report): Report {
  const rest: Report = { ...seen };
  delete (rest as { spy?: unknown }).spy;
  return rest;
}

function allFacts(lang: Lang): Fact[] {
  const steps: StoryStep[] = ["approach", "clash", "key", "after"];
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
    ...steps.flatMap((step) => facts(held, "defense", step, lang)),
    ...["approach", "clash", "key", "return"].flatMap((step) =>
      storyFacts(lang, state(), raid, storyOf(state(), raid, raidLost), step as StoryStep),
    ),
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

  it("la contre-épreuve : un mot écrit à l'écran est refusé", () => {
    expect("Sa défense : 18").not.toMatch(NUMBER);
    expect("12 min").toMatch(NUMBER);
    expect("+12\u00A0%").toMatch(NUMBER);
  });

  it("la clé d'une défense : la Paroi et son niveau, sa part, la clé ; le héros, son niveau et +4 %", () => {
    const key = facts(held, "defense", "key");
    const wall = key.find((fact) => fact.parts.some((part) => part.icon?.kind === "wall"));
    expect(wall?.parts[0]).toEqual({ icon: { kind: "wall" }, level: 3 });
    expect(shown(wall ?? { label: "", parts: [] })).toEqual(["13"]);
    expect(wall?.parts.at(-1)?.icon).toEqual({ kind: "line", name: "key" });
    expect(wall?.label).toContain("Sans elles, la défense cédait.");
    const hero = key.find((fact) => fact.label.startsWith("Limule"));
    expect(hero?.parts).toEqual([
      { icon: { kind: "line", name: "heroes" }, name: "Limule", level: 3 },
      { text: "+4\u00A0%" },
      { icon: { kind: "line", name: "defense" } },
    ]);
  });

  it("un rapport d'avant, sans héros ni niveau, n'en montre aucun", () => {
    const { hero, ...side } = held.defender;
    expect(hero).toBeDefined();
    const plain: Battle = {
      ...held,
      defender: {
        ...side,
        lines: held.defender.lines.map(({ key, value, percent }) => ({ key, value, percent })),
      },
    };
    const key = facts(plain, "defense", "key");
    expect(key.flatMap((fact) => fact.parts).some((part) => part.level !== undefined)).toBe(false);
    expect(key.some((fact) => fact.label.includes("Limule"))).toBe(false);
  });

  it("une attaque perdue : l'écart en moins, la cellule qu'il fallait en plus", () => {
    const kept = report("raid", raidLost, { won: false });
    const key = storyFacts("fr", state(), kept, storyOf(state(), kept, raidLost), "key");
    // 40 − 27 + 1 : à égalité, la garde tient.
    expect(key[0]?.parts).toEqual([{ icon: { kind: "line", name: "gap" }, text: "−14" }]);
    const tip = key.find((fact) => fact.label.includes("de plus"));
    expect(iconsOf(tip ?? { label: "", parts: [] })).toEqual([
      { kind: "line", name: "gap" },
      { kind: "troop", id: "hunter" },
    ]);
    expect(shown(tip ?? { label: "", parts: [] })).toEqual(["+2"]);
  });

  it("le retour : le butin à 0, les pertes, la réserve pleine, chacun à son icône", () => {
    const kept = report("raid", raidLost, { won: false, lost: 3_000_000 });
    const back = storyFacts("fr", state(), kept, storyOf(state(), kept, raidLost), "return");
    expect(back.map((fact) => fact.parts)).toEqual([
      [{ icon: { kind: "line", name: "loot" }, text: "0" }],
      [{ icon: { kind: "line", name: "fallen" }, text: "−2" }],
      [{ icon: { kind: "line", name: "full" }, text: "3" }],
    ]);
    expect(back[1]?.label).toBe("2 cellules perdues");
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

  it("la légende nomme chaque icône vue, une fois, et aucune autre", () => {
    const key = facts(held, "defense", "key");
    const legend = legendOf("fr", factIcons(key));
    const ids = legend.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain("wall");
    expect(ids).toContain("heroes");
    expect(ids.at(-1)).toBe("level");
    expect(ids).not.toContain("spy");
    expect(legend.find((entry) => entry.id === "heroes")?.text).toMatch(/^Héros/);
    expect(legendOf("en", factIcons(key)).find((entry) => entry.id === "level")?.text).toBe(
      "Level",
    );
  });

  it("le détail chiffré garde chaque chiffre, et la légende ses colonnes et ses cellules", () => {
    const kept = report("defense", held);
    const detail = battleDetail("fr", state(), kept);
    const mine = detail.sides[1];
    expect(mine?.troops[0]).toMatchObject({
      count: "3",
      force: "30",
      share: "56\u00A0%",
      lost: "−1",
    });
    expect(mine?.losses[0]?.label).toBe(
      "Pertes : 20 % des cellules, soit 1.".replaceAll(" :", "\u00A0:"),
    );
    const wall = mine?.lines[0];
    expect(wall?.parts[0]).toEqual({ icon: { kind: "wall" }, level: 3 });
    const legend = legendOf("fr", detailIcons(detail)).map((entry) => entry.id);
    expect(legend).toEqual(
      expect.arrayContaining(["troop-carrier", "troop-hunter", "share", "fallen", "cell"]),
    );
  });

  it("un combat entre deux autres joueurs, lu dans le fil, nomme les deux camps", () => {
    const names = { attacker: "Ragophe", defender: "Limule" };
    const detail = battleDetail("fr", state(), report("defense", held), names);
    expect(detail.sides.map((side) => side.head.parts[1])).toEqual([
      { name: "Ragophe" },
      { name: "Limule" },
    ]);
    expect(detail.sides.some((side) => side.mine)).toBe(false);
    expect(factIcons(detail.sides.map((side) => side.head))).not.toContainEqual({
      kind: "line",
      name: "cell",
    });
  });
});

describe("le détail d'un combat : ce que le moteur a épargné et ce que la réserve a laissé", () => {
  /**
   * Une attaque de dix chasseuses à 30 % de pertes : le moteur en prend trois (`takeLosses`) ;
   * `spared` : celles qu'un pouvoir militaire a épargnées.
   */
  function raidWith(spared: number): Battle {
    const lost = takeLosses({ ...partyOf(), hunter: 10 }, 30, true).hunter - spared;
    return {
      mine: "attacker",
      attacker: {
        troops: [{ troop: "hunter", count: 10, each: 12, strong: false, lost }],
        lines: [],
        total: 120,
        lossPercent: 30,
      },
      defender: { troops: [], lines: [], total: 50, lossPercent: null },
      attackerWon: true,
      kind: "soft",
    };
  }

  it("un pouvoir qui épargne des cellules : la seconde ligne dit combien", () => {
    const detail = battleDetail("fr", state(), report("raid", raidWith(2)));
    const spared = detail.sides[0]?.losses[1];
    expect(spared?.parts).toEqual([{ icon: { kind: "line", name: "spared" }, text: "2" }]);
  });

  it("sans pouvoir, aucune seconde ligne", () => {
    const detail = battleDetail("fr", state(), report("raid", raidWith(0)));
    expect(detail.sides[0]?.losses).toHaveLength(1);
  });

  it("toutes les réserves pleines : rien de gagné, mais la réserve pleine se dit", () => {
    const kept = report("raid", raidWith(0), { lost: 4_000_000 });
    const detail = battleDetail("fr", state(), kept);
    expect(detail.loot).toBeNull();
    expect(detail.overflow?.parts).toEqual([{ icon: { kind: "line", name: "full" }, text: "4" }]);
    expect(reportGains("fr", kept).at(-1)).toEqual(detail.overflow);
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
