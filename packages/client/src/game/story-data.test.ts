import { DAY_MS, createPlayer, partyOf } from "@o27/core";
import type { Battle, PlayerState, Report } from "@o27/core";
import { TROOP_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { reportTitle } from "./reportText";
import type { BattleReport } from "./reportText";
import { foeOf } from "./journal";
import { spyFacts } from "./spyText";
import { translate } from "./text";
import type { Lang } from "./text";

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 9 * DAY_MS;
const NBSP = String.fromCharCode(0xa0);

/** Ce qu'entend un lecteur d'écran d'un espionnage : la phrase de chaque fait. */
const spyLines = (lang: Lang, report: Report): string[] =>
  spyFacts(lang, report).map((fact) => fact.label);
const held: Battle = {
  mine: "defender",
  attacker: { troops: [], lines: [], total: 48, lossPercent: 30 },
  defender: { troops: [], lines: [], total: 54, lossPercent: 20 },
  attackerWon: false,
  kind: null,
};

function state(): PlayerState {
  return createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
}

function report(kind: Report["kind"], battle: Battle): BattleReport {
  const base = { at: NOW - 60_000, who: "o:12", sugar: 0, bricks: 0, proteins: 0, lost: 0 };
  return { ...base, kind, won: true, troops: 0, battle };
}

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
    expect(reportTitle("fr", state(), seen)).toMatch(/^Espionnage chez .+$/);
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
