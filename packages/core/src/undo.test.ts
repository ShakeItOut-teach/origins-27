import { BALANCE, UNDO } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  MICRO,
  advance,
  applyOrder,
  createPlayer,
  deserializeState,
  serializeState,
  undoClosesAt,
  undoWindow,
} from "./index";
import type { PlayerState } from "./index";
import { formerSave } from "./save-former.fixture";

const SEASON = 1_800_000_000_000;
const WINDOW_MS = UNDO.seconds * 1000;

/** Un joueur bien pourvu, au palier demandé, au cinquième jour. */
function player(tier: number): PlayerState {
  const now = SEASON + 5 * DAY_MS + 3_600_000;
  const base = createPlayer(7, SEASON, now, { worldSeed: 27, slot: 4 });
  return {
    ...base,
    tier,
    counters: { ...base.counters, harvests: 10, organellesBuilt: 3, mutationsChosen: 1 },
    organelles: {
      ...base.organelles,
      mitochondrion: 12,
      vacuole: 2,
      ribosome: 1,
      nucleus: 14,
      nursery: 2,
      // Le Plasmide exprime les évolutions ; le Réticulum les accélère comme le Noyau d’avant.
      plasmid: 14,
      reticulum: 14,
    },
    resources: { sugar: 900_000 * MICRO, bricks: 900_000 * MICRO, proteins: 9000 * MICRO },
    shieldUntil: now + 40 * DAY_MS,
    nextRaidAt: now + 40 * DAY_MS,
  };
}

function ok(state: PlayerState, order: Parameters<typeof applyOrder>[1], at = state.now) {
  const result = applyOrder(state, order, at);
  if (!result.ok) throw new Error(`refusé : ${result.error}`);
  return result.state;
}

describe("annuler pendant une minute (QV-12)", () => {
  it("un chantier annulé aussitôt rend tout, et l'état redevient celui d'avant", () => {
    const before = player(2);
    const started = ok(before, { type: "upgrade", organelle: "mitochondrion" });
    expect(started.undo).toMatchObject({
      target: "construction",
      what: "mitochondrion",
      level: 13,
    });
    const undone = ok(started, { type: "undoStart", target: "construction" });
    expect(undone.resources).toEqual(before.resources);
    expect(undone.construction).toBeNull();
    expect(undone.undo).toBeNull();
    expect(undone.organelles).toEqual(before.organelles);
  });

  it("dans la minute, tout est rendu ; ce qui a poussé entre-temps reste acquis", () => {
    const before = player(2);
    const started = ok(before, { type: "upgrade", organelle: "mitochondrion" });
    const at = started.now + WINDOW_MS;
    const undone = ok(started, { type: "undoStart", target: "construction" }, at);
    const untouched = advance(before, at).state;
    expect(undone.resources).toEqual(untouched.resources);
    expect(undone.construction).toBeNull();
  });

  it("passé la minute, il n'y a plus rien à annuler, et la fenêtre s'efface de l'état", () => {
    const started = ok(player(2), { type: "upgrade", organelle: "mitochondrion" });
    const late = started.now + WINDOW_MS + 1;
    expect(applyOrder(started, { type: "undoStart", target: "construction" }, late)).toEqual({
      ok: false,
      error: "nothingToUndo",
    });
    const later = advance(started, late).state;
    expect(later.undo).toBeNull();
    expect(later.construction).not.toBeNull();
  });

  it("on n'annule que ce qui a été lancé, et rien avant d'avoir bâti", () => {
    const started = ok(player(2), { type: "upgrade", organelle: "mitochondrion" });
    for (const target of ["research", "training"] as const) {
      expect(applyOrder(started, { type: "undoStart", target }, started.now)).toEqual({
        ok: false,
        error: "nothingToUndo",
      });
    }
    const fresh = createPlayer(7, SEASON, SEASON + 1000, { worldSeed: 27, slot: 4 });
    expect(applyOrder(fresh, { type: "undoStart", target: "construction" }, fresh.now)).toEqual({
      ok: false,
      error: "locked",
    });
  });

  it("un chantier mis en file derrière celui qu'on vient de lancer ferme la fenêtre", () => {
    // Le scénario du gardien : niveau 13 lancé, niveau 14 mis en file, puis « annuler » le 13.
    // Le 14 partirait du niveau 12 : un niveau gagné sans le payer. Refusé.
    const started = ok(player(BALANCE.buildQueue.tier), {
      type: "upgrade",
      organelle: "mitochondrion",
    });
    const queued = ok(started, { type: "upgrade", organelle: "mitochondrion" });
    expect(queued.buildQueue).toHaveLength(1);
    expect(applyOrder(queued, { type: "undoStart", target: "construction" }, queued.now)).toEqual({
      ok: false,
      error: "nothingToUndo",
    });
    // Un autre organite en file ferme aussi la fenêtre : rien de ce qui attend n'en dépend.
    const other = ok(started, { type: "upgrade", organelle: "vacuole" });
    expect(applyOrder(other, { type: "undoStart", target: "construction" }, other.now)).toEqual({
      ok: false,
      error: "nothingToUndo",
    });
    expect(undoWindow(other)).toBeNull();
  });

  it("un accélérateur dépensé sur ce qu'on vient de lancer ferme la fenêtre", () => {
    const before = { ...player(7), boosts: 2 };
    const started = ok(before, { type: "research", evolution: "venom" });
    const boosted = ok(started, { type: "useBoost", target: "research" });
    expect(boosted.boosts).toBe(1);
    expect(boosted.undo).toBeNull();
    expect(applyOrder(boosted, { type: "undoStart", target: "research" }, boosted.now)).toEqual({
      ok: false,
      error: "nothingToUndo",
    });
    // Un accélérateur sur autre chose laisse la fenêtre ouverte.
    const built = ok(started, { type: "upgrade", organelle: "mitochondrion" });
    const elsewhere = ok(built, { type: "useBoost", target: "research" });
    expect(elsewhere.undo).toMatchObject({ target: "construction" });
  });

  it("une évolution annulée rend ses trois ressources", () => {
    const before = player(7);
    const started = ok(before, { type: "research", evolution: "venom" });
    expect(started.undo).toMatchObject({ target: "research", what: "venom", level: 1 });
    const undone = ok(started, { type: "undoStart", target: "research" });
    expect(undone.resources).toEqual(before.resources);
    expect(undone.research).toBeNull();
    expect(undone.evolutions).toEqual(before.evolutions);
  });

  it("des naissances annulées avant la première rendent tout ; après la première, plus rien", () => {
    const before = player(4);
    const started = ok(before, { type: "trainTroop", troop: "hunter", count: 3 });
    expect(started.undo).toMatchObject({ target: "training", what: "hunter", level: 3 });
    const undone = ok(started, { type: "undoStart", target: "training" });
    expect(undone.resources).toEqual(before.resources);
    expect(undone.training).toBeNull();
    expect(undone.troops).toEqual(before.troops);
    const firstBorn = started.training?.nextAt ?? 0;
    if (firstBorn <= started.now + WINDOW_MS) {
      expect(applyOrder(started, { type: "undoStart", target: "training" }, firstBorn)).toEqual({
        ok: false,
        error: "nothingToUndo",
      });
    }
  });

  it("la fenêtre ouverte se sauvegarde et se relit à l'identique", () => {
    const started = ok(player(2), { type: "upgrade", organelle: "mitochondrion" });
    const text = serializeState(started);
    expect(text).toContain('"undo":{"target":"construction"');
    expect(deserializeState(text)).toEqual(started);
    expect(serializeState(deserializeState(text))).toBe(text);
  });

  it("une fenêtre abîmée est refusée ; avant la version 20, elle est ignorée", () => {
    const started = ok(player(2), { type: "upgrade", organelle: "mitochondrion" });
    const text = serializeState(started);
    const good = '"target":"construction","what":"mitochondrion"';
    expect(text).toContain(good);
    for (const bad of [
      '"target":"boost","what":"mitochondrion"',
      '"target":"construction","what":"venom"',
      '"target":"training","what":"mitochondrion"',
    ]) {
      expect(() => deserializeState(text.replace(good, bad))).toThrow(TypeError);
    }
    expect(() => deserializeState(text.replace('"level":13', '"level":0'))).toThrow(TypeError);
    const paid = /"paid":\{[^}]*\}/u;
    expect(text).toMatch(paid);
    expect(() => deserializeState(text.replace(paid, '"paid":7'))).toThrow(TypeError);
    expect(() => deserializeState(text.replace(paid, '"paid":{"sugar":-1}'))).toThrow(TypeError);
    const old = deserializeState(formerSave(text, 19));
    expect(old.undo).toBeNull();
  });

  it("la fenêtre se ferme à la fin de la minute, ou plus tôt si le lancement avance avant", () => {
    const born = ok(player(4), { type: "trainTroop", troop: "hunter", count: 3 });
    const open = born.undo;
    if (open === null || born.training === null) throw new Error("rien de lancé");
    expect(undoClosesAt(born, open)).toBe(Math.min(open.until, born.training.nextAt));
    const built = ok(player(2), { type: "upgrade", organelle: "mitochondrion" });
    if (built.undo === null) throw new Error("rien de lancé");
    expect(undoClosesAt(built, built.undo)).toBe(built.undo.until);
  });
});
