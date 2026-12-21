import { DAY_MS, createPlayer, partyOf } from "@o27/core";
import type { Battle, PlayerState, Report } from "@o27/core";
import { TROOP_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { reportTitle } from "./reportText";
import type { BattleReport } from "./reportText";
import { foeOf } from "./journal";
import { spyFacts } from "./spyText";
import { storyOf } from "./story";
import { storyFacts } from "./storyText";
import { translate } from "./text";
import type { Lang } from "./text";

/** Les phrases d'une image du récit : ce qu'entend un lecteur d'écran. */
const storyLines = (...args: Parameters<typeof storyFacts>): string[] =>
  storyFacts(...args).map((fact) => fact.label);

/**
 * Ce que les récits disent des données ajoutées au rapport (ADR 0146) : le héros, le niveau de la
 * Paroi, l'espionnage. Seulement quand le rapport les donne ; jamais de chance.
 */
const SEASON = 1_800_000_000_000;
const NOW = SEASON + 9 * DAY_MS;
const NBSP = String.fromCharCode(0xa0);

/** Ce qu'entend un lecteur d'écran d'un espionnage : la phrase de chaque fait. */
const spyLines = (lang: Lang, report: Report): string[] =>
  spyFacts(lang, report).map((fact) => fact.label);
const LIMULE = { hero: "heros-limule", level: 3, stars: 1, percent: 4 } as const;
const HELICOPRION = { hero: "heros-helicoprion", level: 2, stars: 0, percent: 6 } as const;

/** Une défense tenue de justesse : 54 contre 48, la Paroi au niveau 3 et un héros défensif. */
const held: Battle = {
  mine: "defender",
  attacker: {
    troops: [{ troop: "hunter", count: 4, each: 12, strong: false, lost: 2 }],
    lines: [],
    total: 48,
    lossPercent: 30,
    hero: HELICOPRION,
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

const raid: Battle = {
  mine: "attacker",
  attacker: {
    troops: [{ troop: "hunter", count: 8, each: 12, strong: false, lost: 1 }],
    lines: [],
    total: 96,
    lossPercent: 10,
    hero: HELICOPRION,
  },
  defender: { troops: [], lines: [], total: 62, lossPercent: null },
  attackerWon: true,
  kind: "soft",
};

function state(): PlayerState {
  return createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
}

function report(kind: Report["kind"], battle: Battle): BattleReport {
  const base = { at: NOW - 60_000, who: "o:12", sugar: 0, bricks: 0, proteins: 0, lost: 0 };
  return { ...base, kind, won: true, troops: 0, battle };
}

function lines(battle: Battle, kind: Report["kind"], step: "clash" | "key", lang: Lang = "fr") {
  const kept = report(kind, battle);
  return storyLines(lang, state(), kept, storyOf(state(), kept, battle), step);
}

/** Le même combat, tel qu'un rapport d'avant l'ADR 0146 le garde : sans héros ni niveau. */
function before(battle: Battle): Battle {
  const plain = (side: Battle["attacker"]): Battle["attacker"] => ({
    troops: side.troops,
    lines: side.lines.map(({ key, value, percent }) => ({ key, value, percent })),
    total: side.total,
    lossPercent: side.lossPercent,
  });
  return { ...battle, attacker: plain(battle.attacker), defender: plain(battle.defender) };
}

describe("le héros dans le récit (ADR 0146)", () => {
  it("la clé d'une défense nomme le héros défensif, son niveau et ce qu'il a ajouté", () => {
    expect(lines(held, "defense", "key")).toContain(
      `Limule, niveau 3, gardait la cellule${NBSP}: +4${NBSP}% de défense.`,
    );
    expect(lines(held, "defense", "key", "en")).toContain(
      "Horseshoe crab, level 3, guarded the cell: +4% defence.",
    );
  });

  it("le choc nomme le héros d'en face ; la clé d'une attaque, le héros offensif", () => {
    expect(lines(held, "defense", "clash")).toContain(
      `En face, Hélicoprion, niveau 2, menait l’attaque${NBSP}: +6${NBSP}% d’attaque.`,
    );
    expect(lines(raid, "raid", "key")).toContain(
      `Hélicoprion, niveau 2, menait l’attaque${NBSP}: +6${NBSP}% d’attaque.`,
    );
  });

  it("un rapport sans héros n'en parle pas", () => {
    const all = [
      ...lines(before(held), "defense", "key"),
      ...lines(before(held), "defense", "clash"),
    ];
    expect(all.join(" ")).not.toMatch(/Limule|Hélicoprion|niveau/);
    expect(storyOf(state(), report("defense", before(held)), before(held)).hero).toBeNull();
  });

  it("des renforts ne nomment pas le héros de l'allié", () => {
    expect(lines(held, "escort", "key").join(" ")).not.toMatch(/Limule/);
  });
});

describe("le niveau de la Paroi dans le récit (ADR 0146)", () => {
  it("la clé dit le niveau de la Paroi quand le rapport le garde", () => {
    const key = lines(held, "defense", "key");
    expect(key.join(" ")).toContain(`Paroi niveau 3 et membrane${NBSP}: 13.`);
    expect(key.join(" ")).toContain("Sans elles, la défense cédait.");
  });

  it("au niveau 0, la membrane seule ; sans niveau, la ligne d'avant", () => {
    const bare: Battle = {
      ...held,
      defender: { ...held.defender, lines: [{ key: "wall", value: 1, percent: 0, level: 0 }] },
    };
    expect(lines(bare, "defense", "key")).toContain(`Membrane seule${NBSP}: 1.`);
    const key = lines(before(held), "defense", "key");
    expect(key.join(" ")).toContain(`Membrane et Paroi${NBSP}: 13.`);
    expect(key.join(" ")).not.toMatch(/niveau/);
  });

  it("aucun récit ne parle de chance", () => {
    const all = [...lines(held, "defense", "key"), ...lines(raid, "raid", "key")];
    expect(all.join(" ")).not.toMatch(/chance|hasard|luck/i);
  });
});

describe("le rapport d'espionnage (ADR 0146)", () => {
  const base = { at: NOW - 60_000, who: "o:12", sugar: 0, bricks: 0, proteins: 0, lost: 0 };
  const seen: Report = {
    ...base,
    kind: "spy",
    won: true,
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

  it("son titre nomme l'espionné ; déjoué, la sonde perdue", () => {
    expect(reportTitle("fr", state(), seen)).toMatch(/^Espionnage de .+$/);
    expect(reportTitle("fr", state(), { ...seen, won: false })).toMatch(/^Sonde perdue chez .+$/);
    expect(foeOf(seen)).toBe("o:12");
  });

  it("dit ce que la sonde a vu, une phrase par chose vue", () => {
    const told = spyLines("fr", seen);
    expect(told[0]).toBe("Rapport de niveau 9.");
    expect(told).toContain(`Sa défense${NBSP}: 31.`);
    expect(told).toContain(`Ses ressources${NBSP}: 120 en tout.`);
    expect(told).toContain(`À prendre${NBSP}: ATP 40, Lipides 30 et Protéines 5.`);
    expect(told.some((line) => line.startsWith(`Cellules filles${NBSP}: `))).toBe(true);
    expect(told.at(-1)).toMatch(/^Sous protection, pour .+\.$/);
  });

  it("un espionnage complet nomme toutes les sortes vues, pas seulement les trois premières", () => {
    const kinds = TROOP_IDS.slice(0, 5);
    expect(kinds).toHaveLength(5);
    const troops = partyOf(Object.fromEntries(kinds.map((id, index) => [id, index + 1])));
    const told = spyLines("fr", { ...seen, spy: { level: 9, troops } });
    const line = told.find((entry) => entry.startsWith(`Cellules filles${NBSP}: `)) ?? "";
    for (const [index, id] of kinds.entries()) {
      expect(line).toContain(`${translate("fr", `troop.${id}.name`)}${NBSP}: ${String(index + 1)}`);
    }
    // De la plus nombreuse à la moins nombreuse, avec un seul « et » à la fin.
    expect(line.match(/ et /g)).toHaveLength(1);
    expect(line.indexOf(translate("fr", `troop.${kinds[4] ?? "hunter"}.name`))).toBeLessThan(
      line.indexOf(translate("fr", `troop.${kinds[0] ?? "hunter"}.name`)),
    );
  });

  it("ne dit que ce qu'il garde : un organisme simulé, sa garde seule", () => {
    const told = spyLines("fr", { ...seen, spy: { level: 4, defense: 18 } });
    expect(told).toEqual(["Rapport de niveau 4.", `Sa défense${NBSP}: 18.`]);
    expect(spyLines("en", { ...seen, spy: { level: 1 } })).toEqual(["Level 1 report."]);
  });

  it("déjoué, il dit que la sonde est perdue ; un autre rapport n'a pas ces lignes", () => {
    const failed: Report = { ...base, kind: "spy", won: false, troops: 0 };
    expect(spyLines("fr", failed)).toHaveLength(1);
    expect(spyLines("fr", failed)[0]).toMatch(/sonde est perdue/);
    expect(spyLines("fr", report("defense", held))).toEqual([]);
  });
});
