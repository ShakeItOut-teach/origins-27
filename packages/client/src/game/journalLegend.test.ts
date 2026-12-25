import type { Battle, Report } from "@o27/core";
import { describe, expect, it } from "vitest";
import { line } from "./facts";
import type { JournalEntry } from "./journal";
import { journalIcons } from "./journalLegend";

const side = { troops: [], lines: [], total: 1, lossPercent: 0 };
const BATTLE: Battle = {
  mine: "attacker",
  attacker: side,
  defender: side,
  attackerWon: true,
  kind: null,
} as unknown as Battle;

/** Une attaque gagnée contre la place 12 de l'océan. */
const RAID: Report = {
  at: 0,
  kind: "raid",
  won: true,
  who: "o:12",
  sugar: 0,
  bricks: 0,
  proteins: 0,
  lost: 0,
  troops: 0,
  battle: BATTLE,
};
const ENTRIES: readonly JournalEntry[] = [{ kind: "one", report: RAID }];

describe("la légende des Récits (ADR 0144, F-16)", () => {
  it("les icônes des lignes ne lisent que les rapports : la sorte et l'issue d'un combat", () => {
    expect(journalIcons("fr", ENTRIES).slice(0, 2)).toEqual([line("attack"), line("won")]);
  });
});
