import { SAVE_VERSION, DAY_MS, createPlayer, serializeState } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { describe, expect, it } from "vitest";
import { START, setup } from "./router-setup";

const AT = START + 10 * DAY_MS;
const PLAYER = "10000000-0000-4000-8000-000000000001";
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const STOCK = { sugar: 9_000_000_000, bricks: 8_000_000_000, proteins: 7_000_000 };
const PAID = { sugar: 123_000_000, bricks: 456_000_000 };

function former(version: number) {
  const t = setup();
  t.time.now = AT;
  const born = createPlayer(7, START, AT, { worldSeed: 27, slot: 3 });
  const saved = JSON.parse(
    serializeState({
      ...born,
      tier: 9,
      resources: STOCK,
      organelles: { ...born.organelles, nucleus: 6, junctions: 1 },
      construction: {
        organelle: "junctions",
        toLevel: 2,
        endsAt: AT + DAY_MS,
        durationMs: DAY_MS,
        helped: true,
      },
      buildQueue: [
        { organelle: "junctions", toLevel: 3, paid: PAID },
        { organelle: "vacuole", toLevel: 5, paid: { sugar: 1, bricks: 1 } },
      ],
      shieldUntil: AT + 5 * DAY_MS,
      nextRaidAt: AT + 30 * DAY_MS,
    }),
  ) as Record<string, unknown>;
  t.states.set(PLAYER, { etat: { ...saved, version }, version: 1 });
  const kept = () => t.states.get(PLAYER)?.etat as PlayerState;
  const send = async (n: number, order: object) =>
    (await t.post("ordre", { orderId: id(n), order })).body as {
      status: string;
      state: PlayerState;
    };
  return { t, kept, send };
}

const BUILT = { sugar: 180_000_000 + 288_000_000, bricks: 432_000_000 + 432_000_000 };

describe("les Jonctions retirées, par le serveur (ADR 0201)", () => {
  it.each([36, 40])(
    "une partie en version %s est remboursée une seule fois, à sa première visite ou à la suivante",
    async (version) => {
      const { t, kept, send } = former(version);
      const visit = (await t.post("etat", {})).body as { state: PlayerState };
      const back = visit.state.resources;
      expect(back.bricks - STOCK.bricks).toBe(BUILT.bricks + PAID.bricks);
      expect(back.sugar - STOCK.sugar).toBe(BUILT.sugar + PAID.sugar);
      expect(visit.state.organelles.junctions).toBe(0);
      expect(visit.state.construction).toMatchObject({ organelle: "vacuole", toLevel: 5 });

      const again = (await t.post("etat", {})).body as { state: PlayerState };
      expect(again.state.resources).toEqual(back);

      const order = { type: "joinAlliance", banner: "krk" };
      expect(await send(1, order)).toMatchObject({ status: "done", outcome: { ok: true } });
      const once = kept();
      expect(once.version).toBe(SAVE_VERSION);
      expect(once.resources).toEqual(back);
      expect(await send(1, order)).toMatchObject({ replayed: true });
      expect(kept()).toEqual(once);
    },
  );

  it("un site resté ouvert qui l'améliore encore est refusé, sans rien perdre (C-16)", async () => {
    const { send } = former(40);
    for (const [n, type] of ["build", "upgrade"].entries()) {
      const reply = await send(n + 1, { type, organelle: "junctions" });
      expect(reply).toMatchObject({ status: "done", outcome: { ok: false, error: "locked" } });
      expect(reply.state.resources.bricks).toBe(STOCK.bricks + BUILT.bricks + PAID.bricks);
    }
  });
});
