import { DAY_MS, advance, createPlayer, serializeState } from "@o27/core";
import type { QuestId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { START, setup } from "./router-setup";

const AT = START + 10 * DAY_MS;
const PLAYER = "10000000-0000-4000-8000-000000000001";
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

function ready(quest: QuestId, challenge = false) {
  const born = createPlayer(7, START, AT, { worldSeed: 27, slot: 3 });
  const { state } = advance({ ...born, tier: 9, nextRaidAt: AT + 30 * DAY_MS }, AT);
  const items = [{ id: quest, target: 1, progress: 1, challenge, claimed: false }];
  const t = setup();
  t.time.now = AT;
  const text = serializeState({ ...state, quests: { day: 11, items } });
  t.states.set(PLAYER, { etat: JSON.parse(text), version: 1 });
  const claim = async (n: number, index = 0) =>
    (await t.post("ordre", { orderId: id(n), order: { type: "claimQuest", index } })).body;
  const noted = () =>
    (t.db.argsOf("noter_gestes") as { p_gestes: unknown }[]).map(({ p_gestes }) => p_gestes);
  return { claim, noted };
}

describe("la mesure des quêtes (C-17, ADR 0244)", () => {
  it("un coffre pris compte sous le nom de sa quête, une seule fois même rejoué", async () => {
    const { claim, noted } = ready("sayHello");
    await claim(1);
    await claim(1);
    expect(noted()).toEqual([{ questSayHello: 1 }]);
  });

  it("les quêtes d'avant comptent ensemble, un défi ou un refus ne compte pas", async () => {
    const former = ready("build");
    await former.claim(1);
    expect(former.noted()).toEqual([{ questOther: 1 }]);
    const challenge = ready("challengeHunts", true);
    await challenge.claim(1);
    expect(challenge.noted()).toEqual([]);
    const refused = ready("build");
    await refused.claim(1, 4);
    expect(refused.noted()).toEqual([]);
  });
});
