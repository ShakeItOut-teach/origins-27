import { SAVE_VERSION, DAY_MS, MICRO, createPlayer, partyOf, serializeState } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { GESTURE_KEEP_DAYS, SPLICED_CELLS_MAX } from "@o27/data";
import { describe, expect, it } from "vitest";
import { START, setup } from "./router-setup";

const AT = START + 10 * DAY_MS;
const PLAYER = "10000000-0000-4000-8000-000000000001";
const DONE = { status: "done", outcome: { ok: true } };
const TO_T2 = { type: "transformTroop", troop: "hunter", into: "toxic", count: 10 };
const CANCEL = { type: "undoStart", target: "splicing" };
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

function served(change: Partial<PlayerState> = {}) {
  const born = createPlayer(7, START, AT, { worldSeed: 27, slot: 3 });
  const levels = { nucleus: 5, mitochondrion: 8, vacuole: 6, nursery: 5, reticulum: 5 };
  const state: PlayerState = {
    ...born,
    tier: 9,
    troopRank: 3,
    organelles: { ...born.organelles, ...levels, spliceosome: 1 },
    troops: partyOf({ hunter: 2000 }),
    resources: { sugar: 9e6 * MICRO, bricks: 9e6 * MICRO, proteins: 9e6 * MICRO },
    shieldUntil: AT + 5 * DAY_MS,
    nextRaidAt: AT + 30 * DAY_MS,
    ...change,
  };
  const t = setup();
  t.time.now = AT;
  t.states.set(PLAYER, { etat: JSON.parse(serializeState(state)) as unknown, version: 1 });
  const send = async (n: number, order: object) => await t.post("ordre", { orderId: id(n), order });
  const kept = () => t.states.get(PLAYER)?.etat as PlayerState;
  return { t, send, kept };
}

function counted(gestures: Readonly<Record<string, number>>) {
  return {
    p_jour: new Date(AT).toISOString().slice(0, 10),
    p_palier: 9,
    p_gestes: gestures,
    p_plafond: SPLICED_CELLS_MAX,
    p_garder_jours: GESTURE_KEEP_DAYS,
  };
}

describe("transformTroop, par le serveur (ADR 0197)", () => {
  it("le moteur calcule le prix et l'arrivée ; l'ordre rejoué ne change rien", async () => {
    const { send, kept, t } = served();
    const before = kept().resources;
    expect((await send(1, TO_T2)).body).toMatchObject(DONE);
    const once = kept();
    expect(before.proteins - once.resources.proteins).toBe(36 * MICRO);
    expect(once.troops.hunter).toBe(1990);
    expect(once.splicing?.lots).toMatchObject([{ troop: "hunter", into: "toxic", remaining: 10 }]);
    expect((await send(1, TO_T2)).body).toMatchObject({ replayed: true });
    expect(kept()).toEqual(once);
    await t.settle();
    expect(t.db.argsOf("noter_gestes")).toHaveLength(1);
  });

  it("deux ordres en même temps : chacun prend les siennes, aucune cellule en double", async () => {
    const { send, kept } = served({ troops: partyOf({ hunter: 15 }) });
    const replies = await Promise.all([send(1, TO_T2), send(2, TO_T2)]);
    const ok = replies.filter(
      ({ body }) => (body as { outcome?: { ok: boolean } }).outcome?.ok === true,
    );
    expect(ok).toHaveLength(1);
    expect(kept().troops.hunter).toBe(5);
    expect(kept().splicing?.lots).toHaveLength(1);
  });

  it.each([
    ["un prix", { ...TO_T2, cost: 0 }],
    ["une durée", { ...TO_T2, durationMs: 1 }],
    ["aucune cellule", { ...TO_T2, count: 0 }],
    ["une demi-cellule", { ...TO_T2, count: 1.5 }],
    ["trop de cellules", { ...TO_T2, count: 1_000_001 }],
    ["une troupe inconnue", { ...TO_T2, into: "dragon" }],
    ["sans arrivée", { type: "transformTroop", troop: "hunter", count: 1 }],
  ])("le schéma refuse %s", async (_name, order) => {
    const { send, kept } = served();
    const before = kept();
    expect((await send(1, order)).status).toBe(400);
    expect(kept()).toEqual(before);
  });

  it("le bâtiment pas encore bâti, ou pas encore ouvert, refuse l'ordre", async () => {
    const born = served();
    const { organelles } = born.kept();
    const none = { ...organelles, spliceosome: 0 };
    const absent = served({ organelles: none });
    expect((await absent.send(1, TO_T2)).body).toMatchObject({
      outcome: { ok: false, error: "needsOrganelle" },
    });
    const early = served({ organelles: none, troopRank: 1 });
    for (const [n, order] of [TO_T2, { type: "build", organelle: "spliceosome" }].entries()) {
      expect((await early.send(n + 1, order)).body).toMatchObject({
        outcome: { ok: false, error: "locked" },
      });
    }
  });

  it("annuler rend tout dans la minute, puis n'a plus rien à rendre", async () => {
    const { send, kept } = served();
    const before = kept();
    await send(1, TO_T2);
    expect((await send(2, CANCEL)).body).toMatchObject(DONE);
    expect(kept().resources).toEqual(before.resources);
    expect(kept().troops).toEqual(before.troops);
    expect((await send(3, CANCEL)).body).toMatchObject({
      outcome: { ok: false, error: "nothingToUndo" },
    });
  });

  it("une partie en version 36, 40 ou 41 s'ouvre, garde tout et reçoit le bâtiment à zéro", async () => {
    for (const version of [36, 40, 41]) {
      const { t, send, kept } = served();
      const saved = kept() as unknown as Record<string, unknown>;
      const { spliceosome, ...organelles } = kept().organelles;
      expect(spliceosome).toBe(1);
      t.states.set(PLAYER, { etat: { ...saved, organelles, version }, version: 1 });
      expect((await send(1, { type: "harvest", taps: 1 })).status).toBe(200);
      expect(kept()).toMatchObject({
        version: SAVE_VERSION,
        organelles: { ...organelles, spliceosome: 0 },
        troops: saved.troops,
      });
    }
  });

  it("compte les lots d'un niveau, ceux de plusieurs, et leurs cellules (C-17)", async () => {
    const { t, send } = served();
    await send(1, TO_T2);
    await send(2, { ...TO_T2, into: "rotifer", count: 7 });
    await send(3, { ...TO_T2, count: 1500 });
    await send(4, { ...TO_T2, count: 5000 });
    await t.settle();
    expect(t.db.argsOf("noter_gestes")).toEqual([
      counted({ spliceNext: 1, spliceCells: 10 }),
      counted({ spliceFar: 1, spliceCells: 7, spliceFarCells: 7 }),
      counted({ spliceNext: 1, spliceCells: SPLICED_CELLS_MAX }),
    ]);
  });
});
