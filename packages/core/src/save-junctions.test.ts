import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  SAVE_VERSION,
  DAY_MS,
  applyOrder,
  deserializeState,
  serializeState,
  seasonEndsAt,
  summarizeAbsence,
} from "./index";
import { inHalfPoints, renumbered, withoutTapBudget } from "./save-former.fixture";
import { SAVE_V24, SAVE_V27 } from "./saves.fixture";
import { SAVE_V36 } from "./saves-heros.fixture";
import { SAVE_V40_JUNCTIONS, SAVE_V41 } from "./saves-jonctions.fixture";
import { levelCost, levelDuration, topLevel } from "./stats";

interface Stock {
  readonly resources: { sugar: number; bricks: number; proteins: number };
  readonly organelles: Record<string, number>;
}
type Raw = Record<string, unknown> &
  Stock & { now: number; presence: Stock; contest: { week: number; base: number } };

const raw = (save = SAVE_V40_JUNCTIONS): Raw => JSON.parse(save) as Raw;

function variant(edit: (save: Raw) => void, from = SAVE_V40_JUNCTIONS): string {
  const save = raw(from);
  edit(save);
  return JSON.stringify(save);
}

const QUEUED = { sugar: 1_643_642_880, bricks: 2_465_464_320 };
const read = deserializeState(SAVE_V40_JUNCTIONS);
const cost = (level: number) => levelCost(read, "junctions", level);
const paidFor = (levels: readonly number[]) =>
  levels
    .map(cost)
    .reduce((sum, one) => ({ sugar: sum.sugar + one.sugar, bricks: sum.bricks + one.bricks }), {
      sugar: 0,
      bricks: 0,
    });

function returned(save: string): { sugar: number; bricks: number; proteins: number } {
  const before = raw(save).resources;
  const { sugar, bricks, proteins } = deserializeState(save).resources;
  return {
    sugar: sugar - before.sugar,
    bricks: bricks - before.bricks,
    proteins: proteins - before.proteins,
  };
}

describe("les Jonctions quittent les sauvegardes (ADR 0201)", () => {
  it("les quatre niveaux bâtis, le chantier et la file sont rendus, et rien n'en reste", () => {
    const back = paidFor([1, 2, 3, 4, 5]);
    expect(cost(1)).toEqual({ sugar: 152_000_000, bricks: 364_800_000, proteins: 0 });
    expect(returned(SAVE_V40_JUNCTIONS)).toEqual({
      sugar: back.sugar + QUEUED.sugar,
      bricks: back.bricks + QUEUED.bricks,
      proteins: 0,
    });
    expect(read.version).toBe(SAVE_VERSION);
    expect(read.organelles.junctions).toBe(0);
    expect(read.presence?.organelles.junctions).toBe(0);
    expect(serializeState(read).match(/"organelle":"junctions"/)).toBeNull();
  });

  it("le chantier suivant de la file démarre, les autres gardent leur prix", () => {
    const { now, buildQueue } = raw() as Raw & { buildQueue: { organelle: string }[] };
    expect(buildQueue.map((entry) => entry.organelle)).toEqual([
      "mitochondrion",
      "junctions",
      "plasmid",
    ]);
    expect(read.construction).toEqual({
      organelle: "mitochondrion",
      toLevel: 7,
      endsAt: now + levelDuration(read, "mitochondrion", 7),
      durationMs: levelDuration(read, "mitochondrion", 7),
      helped: false,
    });
    expect(read.buildQueue).toEqual([buildQueue[2]]);
  });

  it("rien d'autre ne change dans la partie", () => {
    const changed = [
      "version",
      "alliance",
      "organelles",
      "resources",
      "presence",
      "construction",
      "buildQueue",
      "boosts",
      "boostMs",
      "contest",
    ];
    const rest = (save: Raw): Record<string, unknown> =>
      Object.fromEntries(Object.entries(save).filter(([key]) => !changed.includes(key)));
    const before = raw();
    const after = raw(serializeState(read));
    expect(rest(after)).toEqual(rest(raw(inHalfPoints(withoutTapBudget(SAVE_V40_JUNCTIONS)))));
    expect(after.contest).toEqual({ ...before.contest, base: 650 - 4 * 20 });
    expect(after.boostMs).toBe(Number(before.boosts) * 3_600_000);
    expect(after.organelles).toEqual({ ...before.organelles, junctions: 0, spliceosome: 0 });
  });

  it("le bilan du retour ne raconte pas le remboursement comme un gain", () => {
    const { gained, lost } = summarizeAbsence(read, read);
    const without = deserializeState(
      variant((save) => {
        save.organelles.junctions = 0;
        save.presence.organelles.junctions = 0;
        save.construction = null;
        save.buildQueue = [];
      }),
    );
    const plain = summarizeAbsence(without, without);
    expect(gained).toEqual(plain.gained);
    expect(lost).toEqual(plain.lost);
  });

  it("relue deux fois, la partie n'est remboursée qu'une fois", () => {
    const written = serializeState(read);
    expect(deserializeState(written)).toEqual(read);
    expect(serializeState(deserializeState(written))).toBe(written);
    const odd = variant((save) => {
      save.organelles.junctions = 3;
    }, written);
    expect(returned(odd)).toEqual({ sugar: 0, bricks: 0, proteins: 0 });
  });

  it("le prix noté par la fenêtre d'annulation est rendu tel quel, et la fenêtre se ferme", () => {
    const save = variant((one) => {
      one.undo = {
        target: "construction",
        what: "junctions",
        level: 5,
        until: one.now + 60_000,
        paid: { sugar: 777, bricks: 555, proteins: 0 },
      };
    });
    const back = paidFor([1, 2, 3, 4]);
    expect(deserializeState(save).undo).toBeNull();
    expect(returned(save)).toEqual({
      sugar: back.sugar + QUEUED.sugar + 777,
      bricks: back.bricks + QUEUED.bricks + 555,
      proteins: 0,
    });
  });

  it("un chantier d'autre chose reste en cours ; sans Jonctions du tout, rien ne bouge", () => {
    const construction = { organelle: "wall", toLevel: 4, endsAt: 1_800_783_000_000, helped: true };
    const other = variant((save) => {
      save.construction = construction;
    });
    const kept = deserializeState(other);
    const durationMs = 404_800;
    expect(kept.construction).toEqual({ ...construction, durationMs });
    const none = variant((save) => {
      save.organelles.junctions = 0;
      save.presence.organelles.junctions = 0;
      save.construction = null;
      save.buildQueue = [];
    });
    expect(returned(none)).toEqual({ sugar: 0, bricks: 0, proteins: 0 });
    expect(deserializeState(none).construction).toBeNull();
  });

  it("le concours de la puissance garde la progression du joueur", () => {
    const lost = 4 * BALANCE.power.perOrganelleLevel;
    const power = (base: number): string =>
      variant((save) => {
        save.contest = { week: 1, base };
      });
    expect(deserializeState(power(lost + 500)).contest).toEqual({ week: 1, base: 500 });
    expect(deserializeState(power(lost - 1)).contest).toEqual({ week: 1, base: 0 });
    expect(read.contest).toEqual({ week: 1, base: 650 - lost });
    const loot = variant((save) => {
      save.contest = { week: 0, base: 650 };
    });
    expect(deserializeState(loot).contest).toEqual({ week: 0, base: 650 });
  });

  it("une saison déjà fermée garde sa partie telle quelle : le classement figé ne bouge pas", () => {
    const closed = variant((save) => {
      save.now = seasonEndsAt(read);
    });
    const state = deserializeState(closed);
    expect(state.organelles.junctions).toBe(4);
    expect(returned(closed)).toEqual({ sugar: 0, bricks: 0, proteins: 0 });
  });

  it("une partie abîmée ne fait ni tourner sans fin, ni dépasser un entier sûr (B-31)", () => {
    const save = variant((one) => {
      one.organelles.junctions = 9e15;
      one.construction = { organelle: "junctions", toLevel: 9e15, endsAt: one.now + DAY_MS };
      one.buildQueue = [
        { organelle: "junctions", toLevel: 6, paid: { sugar: Number.MAX_SAFE_INTEGER, bricks: 1 } },
      ];
    });
    const state = deserializeState(save);
    expect(state.resources.sugar).toBe(Number.MAX_SAFE_INTEGER);
    expect(Number.isSafeInteger(state.resources.bricks)).toBe(true);
    expect(topLevel("junctions")).toBeLessThan(1000);
    expect(deserializeState(serializeState(state))).toEqual(state);
  });
});

describe("l'exemple figé de la version 41 (B-20)", () => {
  it("ne gagne que le Spliceosome, à zéro ; les dons aux deux recherches restent", () => {
    const state = deserializeState(SAVE_V41);
    expect(serializeState(state)).toBe(renumbered(SAVE_V41, 41));
    expect(state.alliance?.tech.donations).toBeGreaterThan(0);
    expect(state.alliance?.tech.helping).toBeGreaterThan(0);
    expect(state.organelles.junctions).toBe(0);
  });
});

describe("les Jonctions d'une partie plus ancienne (ADR 0201)", () => {
  it("une partie en ligne, en version 36, est remboursée de la même façon", () => {
    const save = variant((one) => {
      one.organelles.junctions = 2;
      one.presence.organelles.junctions = 1;
    }, SAVE_V36);
    const state = deserializeState(save);
    const levels = [1, 2].map((level) => levelCost(state, "junctions", level));
    expect(state.organelles.junctions).toBe(0);
    expect(returned(save).sugar).toBe((levels[0]?.sugar ?? 0) + (levels[1]?.sugar ?? 0));
    expect(returned(save).bricks).toBe((levels[0]?.bricks ?? 0) + (levels[1]?.bricks ?? 0));
  });

  it("de la version 24 à la 27, leur niveau est rendu", () => {
    for (const save of [SAVE_V24, SAVE_V27]) {
      const state = deserializeState(save);
      expect(state.organelles.junctions).toBe(0);
      expect(returned(save)).toMatchObject({ sugar: levelCost(state, "junctions", 1).sugar });
    }
  });

  it("de l'Emballeur aux Jonctions, la file saute d'un coup au premier chantier gardé", () => {
    const paid = { sugar: 1_000, bricks: 2_000 };
    const save = variant((one) => {
      one.construction = { organelle: "golgi", toLevel: 5, endsAt: one.now + DAY_MS };
      one.buildQueue = [
        { organelle: "junctions", toLevel: 2, paid },
        { organelle: "plasmid", toLevel: 4, paid },
      ];
      one.undo = null;
    }, SAVE_V27);
    const state = deserializeState(save);
    expect(state.construction).toMatchObject({ organelle: "plasmid", toLevel: 4 });
    expect(state.buildQueue).toEqual([]);
    const [built, golgi] = [levelCost(state, "junctions", 1), levelCost(state, "golgi", 5)];
    expect(returned(save).sugar).toBe(built.sugar + golgi.sugar + paid.sugar);
  });
});

describe("le bâtiment n'existe plus pour les ordres (ADR 0201)", () => {
  it("ni bâti, ni amélioré ; l'alliance se change sans lui", () => {
    for (const type of ["build", "upgrade"] as const) {
      const step = applyOrder(read, { type, organelle: "junctions" }, read.now);
      expect(step.ok ? null : step.error).toBe("locked");
    }
    const banner = read.alliance?.banner === "krk" ? "aby" : "krk";
    expect(applyOrder(read, { type: "joinAlliance", banner }, read.now).ok).toBe(true);
  });
});
