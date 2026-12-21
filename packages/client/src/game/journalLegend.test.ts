import { createPlayer } from "@o27/core";
import type { Battle, HumanCard, PlayerState, Report } from "@o27/core";
import { RANKING_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { line, sideShape } from "./facts";
import type { JournalEntry } from "./journal";
import { journalCamps, journalIcons } from "./journalLegend";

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

/** Un autre humain de la saison, à la place 12. */
function human(): HumanCard {
  return {
    slot: 12,
    name: "Autre",
    hue: 0,
    tier: 6,
    zone: 0,
    scores: Object.fromEntries(RANKING_IDS.map((id) => [id, 0])) as HumanCard["scores"],
    week: 0,
    contest: 0,
    seenAt: 1,
    family: null,
    banner: null,
    given: 0,
    shield: 0,
  };
}

const player = (): PlayerState => createPlayer(1, 0, 1000, { worldSeed: 10, slot: 4 });

describe("la légende des Récits (ADR 0144, F-16)", () => {
  it("les icônes des lignes ne lisent que les rapports : la sorte et l'issue d'un combat", () => {
    expect(journalIcons("fr", ENTRIES).slice(0, 2)).toEqual([line("attack"), line("won")]);
  });

  it("d'un tic à l'autre, les camps restent le même tableau", () => {
    const state = player();
    const first = journalCamps(state, ENTRIES);
    const later = journalCamps({ ...state, now: state.now + 250 }, ENTRIES);
    expect(later).toBe(first);
    // Le camp se dit par la forme de la carte, jamais par une icône au trait (G-57, D-2).
    expect(first).toEqual([sideShape("pve")]);
  });

  it("une foule qui fait du rival un autre joueur change le camp nommé", () => {
    const state = player();
    const before = journalCamps(state, ENTRIES);
    const after = journalCamps({ ...state, crowd: { cards: [human()] } }, ENTRIES);
    expect(after).not.toBe(before);
    expect(after).toEqual([sideShape("pvp")]);
  });
});
