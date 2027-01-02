import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  advance,
  applyOrder,
  contestEndsAt,
  createPlayer,
  deserializeState,
  serializeState,
} from "./index";
import type { PlayerState } from "./index";
import { SAVE_VERSION } from "./save-version";
import { SAVE_V54 } from "./saves-demi-energie.fixture";
import { renumbered, withoutTapBudget } from "./save-former.fixture";
import { SAVE_V11 } from "./saves.fixture";
import { SAVE_V53 } from "./saves-concours.fixture";
import { SAVE_V52 } from "./saves-gravure.fixture";
import { SAVE_V33_RAID, SAVE_V33_TAMING } from "./saves-sorties.fixture";
import { firstSortie } from "./sorties";

type Raw = Record<string, unknown> & {
  sorties: Record<string, unknown>[];
  chests: Record<string, unknown>[];
};

const POINT = BALANCE.energy.perPoint;
const REGEN = BALANCE.energy.regenSeconds * 1000;
const raw = (save: string): Raw => JSON.parse(save) as Raw;
const numbered = (version: number): string =>
  SAVE_V52.replace('"version":52', `"version":${String(version)}`);
const heldBy = (state: PlayerState) => ({
  gauge: state.energy,
  sorties: state.sorties.map(({ energy }) => energy),
  chests: state.chests.map(({ energy }) => energy),
});

describe("l'énergie d'une partie passe en demi-points (ADR 0272, B-20, C-16)", () => {
  it.each([52, 53])(
    "une partie de la version %i : jauge, sorties et coffres doublés",
    (version) => {
      expect(raw(SAVE_V52)).toMatchObject({
        energy: 5,
        sorties: [{ energy: 2 }, { energy: 2 }],
        chests: [{ energy: 5 }, { energy: 0 }],
      });
      const state = deserializeState(numbered(version));
      expect(heldBy(state)).toEqual({ gauge: 10, sorties: [4, 4], chests: [10, 0] });
      expect(serializeState(state)).toBe(renumbered(SAVE_V52, 52));
    },
  );

  it("une seule fois : relue et réécrite autant qu'on veut, elle ne bouge plus", () => {
    const once = serializeState(deserializeState(SAVE_V52));
    const twice = serializeState(deserializeState(once));
    expect(serializeState(deserializeState(twice))).toBe(once);
    expect(heldBy(deserializeState(once)).gauge).toBe(10);
  });

  it("l'exemple figé de la version 53, celle du concours : seuls le numéro et l'énergie changent, une fois", () => {
    const before = raw(withoutTapBudget(SAVE_V53));
    expect(before).toMatchObject({
      ...{ version: 53, energy: 5, contest: { week: 2, base: 0 } },
      sorties: [
        { type: "hunt", energy: 2 },
        { type: "raid", energy: 2 },
      ],
      chests: [
        { kind: "quest", energy: 5 },
        { kind: "league", energy: 0 },
      ],
    });
    const once = serializeState(deserializeState(SAVE_V53));
    expect(raw(once)).toEqual({
      ...before,
      ...{ version: SAVE_VERSION, energy: 10 },
      sorties: before.sorties.map((sortie) => ({ ...sortie, energy: 4 })),
      chests: before.chests.map((chest, index) => ({ ...chest, energy: [10, 0][index] })),
    });
    expect(serializeState(deserializeState(once))).toBe(once);
  });

  it("la même partie 53, jouée ensuite : l'attaque rappelée et le coffre rendent leurs points, le concours suit", () => {
    const state = deserializeState(SAVE_V53);
    const back = applyOrder(state, { type: "cancelRaid" }, state.now);
    if (!back.ok) throw new Error(back.error);
    expect(back.state.energy).toBe(14);
    const opened = applyOrder(back.state, { type: "openReward", index: 0 }, state.now);
    if (!opened.ok) throw new Error(opened.error);
    expect(opened.state.energy).toBe(24);
    const end = contestEndsAt(state, 2);
    const eve = advance(opened.state, end - 1).state;
    expect(eve.contest).toEqual({ week: 2, base: 0 });
    expect(advance(eve, end).state.contest?.week).toBe(3);
  });

  it("l'exemple figé de la version 54 se relit et se réécrit, seul son numéro change, une demie comprise", () => {
    expect(SAVE_V54).toContain('"version":54');
    const state = deserializeState(SAVE_V54);
    expect(heldBy(state)).toEqual({ gauge: 13, sorties: [1, 2], chests: [10, 0] });
    expect(state.contest).toEqual({ week: 2, base: 0 });
    expect(serializeState(state)).toBe(
      withoutTapBudget(SAVE_V54).replace('"version":54', `"version":${String(SAVE_VERSION)}`),
    );
  });

  it("les sorties gardées à l'ancienne, avant la version 34, doublent aussi", () => {
    const taming = deserializeState(SAVE_V33_TAMING);
    const before = raw(SAVE_V33_TAMING) as Raw & Record<"hunt" | "expedition", { energy: number }>;
    expect(firstSortie(taming, "hunt")?.energy).toBe(before.hunt.energy * 2);
    expect(firstSortie(taming, "expedition")?.energy).toBe(before.expedition.energy * 2);
    const raided = deserializeState(SAVE_V33_RAID);
    const paid = raw(SAVE_V33_RAID) as Raw & Record<"raid", { energy: number }>;
    expect(firstSortie(raided, "raid")?.energy).toBe(paid.raid.energy * 2);
    expect(deserializeState(SAVE_V11).energy).toBe(Number(raw(SAVE_V11).energy) * 2);
  });

  it("une énergie abîmée reste refusée, avant comme après", () => {
    for (const save of [SAVE_V52, SAVE_V54]) {
      for (const bad of [-1, 1.5, "5", null, Number.MAX_SAFE_INTEGER * 2]) {
        const broken = raw(save);
        const [sortie] = broken.sorties;
        const [chest] = broken.chests;
        for (const change of [
          { energy: bad },
          { sorties: [{ ...sortie, energy: bad }] },
          { chests: [{ ...chest, energy: bad }] },
        ]) {
          const text = JSON.stringify({ ...broken, ...change });
          expect(() => deserializeState(text), JSON.stringify(change)).toThrow(TypeError);
        }
      }
    }
  });

  it("l'attaque partie avant, rappelée après, rend les deux points payés", () => {
    const state = deserializeState(SAVE_V52);
    const back = applyOrder(state, { type: "cancelRaid" }, state.now);
    if (!back.ok) throw new Error(back.error);
    expect(back.state.energy).toBe(state.energy + 2 * POINT);
  });

  it("le coffre gagné avant, ouvert après, donne les mêmes points", () => {
    const state = deserializeState(SAVE_V52);
    const opened = applyOrder(state, { type: "openReward", index: 0 }, state.now);
    if (!opened.ok) throw new Error(opened.error);
    expect(opened.state.energy).toBe(state.energy + 5 * POINT);
  });

  it("le temps déjà attendu n'est pas perdu, et la jauge pleine le reste", () => {
    const quiet: Raw = {
      ...raw(SAVE_V52),
      sorties: [],
      chests: [],
      firstHour: null,
      autoHarvest: false,
    };
    const now = Number(quiet.now);
    const read = (energy: number, energyAt: number): PlayerState => {
      const text = JSON.stringify({ ...quiet, autoNext: undefined, energy, energyAt });
      return advance(deserializeState(text), now).state;
    };
    expect(read(5, now - REGEN - 1000)).toMatchObject({ energy: 11, energyAt: now - 1000 });
    expect(read(5, now - 1000).energy).toBe(10);
    expect(read(10, now - 1000).energy).toBe(BALANCE.energy.max);
    expect(read(15, now).energy).toBe(30);
  });

  it("une partie neuve naît la jauge pleine, et se relit telle quelle", () => {
    const born = createPlayer(7, 0, 1000);
    expect(born.energy).toBe(10 * POINT);
    expect(deserializeState(serializeState(born))).toEqual(born);
  });
});
