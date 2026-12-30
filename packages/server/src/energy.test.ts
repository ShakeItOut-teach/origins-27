import {
  DAY_MS,
  SAVE_VERSION,
  createPlayer,
  partyOf,
  serializeState,
  visiblePrey,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { describe, expect, it } from "vitest";
import { START, setup } from "./router-setup";

const AT = START + 10 * DAY_MS;
const PLAYER = "10000000-0000-4000-8000-000000000001";
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const CHEST = { kind: "quest", at: AT - 1000, level: 0, sugar: 0, bricks: 0, proteins: 0 } as const;
const [PREY] = visiblePrey(27, 3);
const HUNT = { type: "sendHunt", prey: PREY?.id ?? "", party: partyOf({ hunter: 5 }) };

function former(version: number, energy: number) {
  const t = setup();
  t.time.now = AT;
  const born = createPlayer(7, START, AT, { worldSeed: 27, slot: 3 });
  const saved = JSON.parse(
    serializeState({
      ...born,
      ...{ tier: 9, energyAt: AT, firstHour: null, troops: partyOf({ hunter: 40 }) },
      ...{ shieldUntil: AT + 5 * DAY_MS, nextRaidAt: AT + 30 * DAY_MS },
      chests: [{ ...CHEST, energy: 5, boosts: 0 }],
    }),
  ) as Record<string, unknown>;
  t.states.set(PLAYER, { etat: { ...saved, version, energy }, version: 1 });
  const kept = () => t.states.get(PLAYER)?.etat as PlayerState;
  const send = async (n: number, order: object) =>
    (await t.post("ordre", { orderId: id(n), order })).body;
  return { t, kept, send };
}

const OK = { status: "done", outcome: { ok: true } };

describe("l'énergie en demi-points, par le serveur (ADR 0272, C-16)", () => {
  it.each([52, 53])(
    "une partie en version %i ouverte par un ordre : doublée une fois, le coffre compris",
    async (version) => {
      const { kept, send, t } = former(version, 3);
      expect(await send(1, HUNT)).toMatchObject(OK);
      const once = kept();
      expect(once).toMatchObject({ version: SAVE_VERSION, energy: 5, chests: [{ energy: 10 }] });
      expect(once.sorties).toMatchObject([{ type: "hunt", energy: 1 }]);
      expect(await send(1, HUNT)).toMatchObject({ replayed: true });
      expect(kept()).toEqual(once);
      const visit = (await t.post("etat", {})).body as { state: PlayerState };
      expect(visit.state.energy).toBe(5);
      expect(await send(2, { type: "openReward", index: 0 })).toMatchObject(OK);
      expect(kept().energy).toBe(15);
    },
  );

  it("un ordre ne dit jamais son prix, et sans énergie la chasse est refusée", async () => {
    const { kept, send } = former(52, 0);
    const priced = { ...HUNT, energy: 0 };
    expect(await send(1, priced)).toMatchObject({ status: "invalid" });
    expect(await send(2, HUNT)).toMatchObject({ outcome: { ok: false, error: "noEnergy" } });
    expect(kept().energy).toBe(0);
  });

  it("deux chasses au même instant, un demi-point : une seule part", async () => {
    const { kept, send } = former(SAVE_VERSION, 1);
    const [, other] = visiblePrey(27, 3);
    const replies = await Promise.all([send(1, HUNT), send(2, { ...HUNT, prey: other?.id ?? "" })]);
    const left = replies.filter((one) => (one as { outcome: { ok: boolean } }).outcome.ok);
    expect(left).toHaveLength(1);
    expect(kept().energy).toBe(0);
  });
});
