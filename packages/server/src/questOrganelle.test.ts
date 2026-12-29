import { DAY_MS, MICRO, advance, createPlayer, serializeState } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { describe, expect, it } from "vitest";
import { START, setup } from "./router-setup";

const AT = START + 10 * DAY_MS;
const PLAYER = "10000000-0000-4000-8000-000000000001";
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

function asked() {
  const born = createPlayer(7, START, AT, { worldSeed: 27, slot: 3 });
  const ready: PlayerState = {
    ...born,
    tier: 9,
    organelles: { ...born.organelles, mitochondrion: 3, vacuole: 5, nucleus: 6 },
    resources: { sugar: 1e6 * MICRO, bricks: 1e6 * MICRO, proteins: 0 },
    nextRaidAt: AT + 30 * DAY_MS,
  };
  const { state } = advance(ready, AT);
  const quest = { id: "upgradeStore", target: 1, progress: 0, challenge: false, claimed: false };
  const t = setup();
  t.time.now = AT;
  const text = serializeState({ ...state, quests: null });
  const saved = { ...(JSON.parse(text) as object), quests: { day: 11, items: [quest] } };
  t.states.set(PLAYER, { etat: saved, version: 1 });
  const order = async (n: number, what: object) =>
    (await t.post("ordre", { orderId: id(n), order: what })).body;
  const kept = () => t.states.get(PLAYER)?.etat as PlayerState;
  return { t, order, kept };
}

describe("la quête d'un organite au choix, par le serveur (ADR 0264)", () => {
  it.each([
    ["amélioré", { type: "upgrade", organelle: "mitochondrion" }],
    ["bâti, au premier niveau", { type: "build", organelle: "plasmid" }],
  ])("un organite %s la finit, et son coffre se prend", async (_, order) => {
    const { t, order: send, kept } = asked();
    expect(await send(1, order)).toMatchObject({ status: "done", outcome: { ok: true } });
    const early = await send(2, { type: "claimQuest", index: 0 });
    expect(early).toMatchObject({ outcome: { ok: false, error: "questNotDone" } });
    t.time.now = kept().construction?.endsAt ?? 0;
    const claimed = await send(3, { type: "claimQuest", index: 0 });
    expect(claimed).toMatchObject({ status: "done", outcome: { ok: true } });
    expect(kept().quests?.items[0]).toMatchObject({ progress: 1, claimed: true });
  });
});
