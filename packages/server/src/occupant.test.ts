import { deserializeState, serializeState } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { describe, expect, it } from "vitest";
import { BOB, INFO, setup } from "./router-setup";

const PLAYER = "joueur-1";
const FOE = "o:41";

function kept(t: ReturnType<typeof setup>): PlayerState {
  const row = t.states.get(PLAYER);
  if (row === undefined) throw new Error("partie attendue");
  return deserializeState(JSON.stringify(row.etat));
}

async function visitAfter(arrival: number) {
  const t = setup();
  await t.post("etat", { info: INFO });
  const born = kept(t);
  const before = born.now;
  const known: PlayerState = {
    ...born,
    beatenRivals: [FOE],
    spiedUntil: { [FOE]: before + 2 * 3_600_000 },
    spyLevels: { [FOE]: 3 },
  };
  t.states.set(PLAYER, { etat: JSON.parse(serializeState(known)) as unknown, version: 1 });
  t.db.answer("lire_foule_du_monde", () => ({
    cards: [{ ...BOB, since: before + arrival }],
    taken: {},
  }));
  t.time.now += 120_000;
  const reply = await t.post("etat", { info: INFO });
  return { t, reply, since: before + arrival };
}

describe("un joueur prend la place d'un organisme déjà connu", () => {
  it("sa date d'arrivée va jusqu'à l'écran, et la partie gardée oublie l'ancien occupant", async () => {
    const { t, reply, since } = await visitAfter(60_000);
    expect(reply.status).toBe(200);
    expect(reply.body).toMatchObject({ state: { crowd: { cards: [{ slot: 41, since }] } } });
    expect(kept(t)).toMatchObject({ beatenRivals: [], spiedUntil: {}, spyLevels: {} });
    expect(t.logs).toEqual([]);
  });

  it("déjà là avant l'espionnage et le pillage : rien n'est oublié", async () => {
    const { t } = await visitAfter(-60_000);
    expect(kept(t).beatenRivals).toEqual([FOE]);
    expect(kept(t).spyLevels).toEqual({ [FOE]: 3 });
  });
});
