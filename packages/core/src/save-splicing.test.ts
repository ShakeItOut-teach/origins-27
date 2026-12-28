import { describe, expect, it } from "vitest";
import {
  SAVE_VERSION,
  DAY_MS,
  advance,
  deserializeState,
  lockedSize,
  serializeState,
} from "./index";
import type { PlayerState } from "./index";
import { renumbered } from "./save-former.fixture";
import { SAVE_V36 } from "./saves-heros.fixture";
import { SAVE_V40_JUNCTIONS, SAVE_V41 } from "./saves-jonctions.fixture";
import { SAVE_V42 } from "./saves-spliceosome.fixture";

type Raw = Record<string, unknown>;
const raw = (save: string): Raw => JSON.parse(save) as Raw;
const changed = (change: (splicing: { nextAt: unknown; lots: Raw[] }) => void): string => {
  const save = raw(SAVE_V42);
  change(save.splicing as { nextAt: unknown; lots: Raw[] });
  return JSON.stringify(save);
};

describe("l'exemple figé de la version 42 (B-20)", () => {
  const state = deserializeState(SAVE_V42);

  it("ne change que de numéro, deux lots en cours compris", () => {
    expect(serializeState(state)).toBe(renumbered(SAVE_V42, 42));
    expect(state.organelles.spliceosome).toBe(3);
    expect(state.splicing?.lots.map((lot) => [lot.into, lot.remaining])).toEqual([
      ["toxic", 14],
      ["guardian", 12],
    ]);
  });

  it("ses transformations finissent toutes", () => {
    const after = advance(state, state.now + DAY_MS).state;
    expect(after.splicing).toBeNull();
    expect(lockedSize(state)).toBe(26);
  });

  it.each([
    ["une troupe inconnue", (one: Raw) => (one.troop = "dragon")],
    ["une arrivée d'une autre famille", (one: Raw) => (one.into = "guardian")],
    ["plus de cellules restantes qu'envoyées", (one: Raw) => (one.remaining = 31)],
    ["aucune cellule restante", (one: Raw) => (one.remaining = 0)],
    ["un prix négatif", (one: Raw) => (one.price = { sugar: -1, bricks: 0, proteins: 0 })],
    ["un prix absent", (one: Raw) => delete one.price],
    ["une heure de départ absente", (one: Raw) => delete one.at],
  ])("%s : la sauvegarde est refusée", (_name, spoil) => {
    const save = changed(({ lots }) => {
      const [first] = lots;
      if (first !== undefined) spoil(first);
    });
    expect(() => deserializeState(save)).toThrow(TypeError);
  });

  it("une file vide, trop longue ou sans heure est refusée", () => {
    const empty = changed((splicing) => (splicing.lots = []));
    const long = changed((splicing) => {
      splicing.lots = Array.from({ length: 7 }, () => splicing.lots[0] ?? {});
    });
    const timeless = changed((splicing) => (splicing.nextAt = null));
    for (const save of [empty, long, timeless]) {
      expect(() => deserializeState(save)).toThrow(TypeError);
    }
  });
});

describe("une partie d'avant le Spliceosome (B-20, ADR 0197)", () => {
  it.each([
    ["36, en ligne", SAVE_V36],
    ["40", SAVE_V40_JUNCTIONS],
    ["41", SAVE_V41],
  ])("version %s : troupes gardées, bâtiment à zéro, rien en transformation", (_name, save) => {
    const before = raw(save) as unknown as PlayerState;
    const state = deserializeState(save);
    expect(state.version).toBe(SAVE_VERSION);
    expect(state.troops).toMatchObject(before.troops);
    expect(state.organelles.spliceosome).toBe(0);
    expect(state.presence?.organelles.spliceosome ?? 0).toBe(0);
    expect(state.splicing).toBeNull();
    expect(serializeState(state)).not.toContain('"splicing"');
  });

  it("ce qu'une version d'avant ne connaît pas n'y est jamais lu", () => {
    const early = JSON.stringify({ ...raw(SAVE_V42), version: 41 });
    const state = deserializeState(early);
    expect(state.splicing).toBeNull();
    expect(state.organelles.spliceosome).toBe(0);
  });
});
