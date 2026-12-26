import { createPlayer, deserializeState, serializeState } from "@o27/core";
import { MAX_RELEASED_TIER, elementTier } from "@o27/data";
import { describe, expect, it } from "vitest";
import { NOW, ORDER_ID, START, setup } from "./router-setup";

const PLAYER = "10000000-0000-4000-8000-000000000001";

describe("prendre les coffres d'ami, tant que la page n'existe pas", () => {
  it.each([elementTier("friends"), MAX_RELEASED_TIER])(
    "prendre les coffres d'ami attend son écran : refusé à tous, rien n'est pris (palier %i)",
    async (tier) => {
      const t = setup();
      const born = { ...createPlayer(7, START, NOW, { worldSeed: 27, slot: 3 }), tier };
      t.states.set(PLAYER, { etat: JSON.parse(serializeState(born)) as unknown, version: 1 });
      t.db.answer("coffres_ami", () => 5);
      const order = { type: "takeFriendChests" };
      const { body } = await t.post("ordre", { orderId: ORDER_ID, order });
      expect(body).toMatchObject({ status: "done", outcome: { ok: false, error: "locked" } });
      expect(t.names()).not.toContain("enregistrer_coffres_ami");
      const kept = deserializeState(JSON.stringify(t.states.get(PLAYER)?.etat ?? null));
      expect(kept.heroes.chests).toBe(born.heroes.chests);
    },
  );
});
