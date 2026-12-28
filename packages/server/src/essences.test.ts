import { attackToAvenge } from "@o27/core/hero-page";
import { DAY_MS, orderTier, partyOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { FIGHT_ESSENCES, UNLOCKS } from "@o27/data";
import type { HeroId, Order } from "@o27/data";
import { describe, expect, it } from "vitest";
import { heroMeasures } from "./heroMeasure";
import { handleOrder, handleState } from "./service";
import { ALICE, BOB, NOW, id, stateOf, world } from "./war.fixture";

const HERO: HeroId = "heros-mosasaure";
const OPEN = orderTier("followHero");
const OPENS_ON_DAY = UNLOCKS[OPEN]?.minDay ?? 0;
const { gains } = FIGHT_ESSENCES;
const cells = (state: PlayerState) => state.heroes.cells[HERO];
const body = (n: number, order: Order) => ({ orderId: id(n), order });
const FOLLOW: Order = { type: "followHero", hero: HERO };

const atTier = (tier: number) => (state: PlayerState) => ({ ...state, tier });

describe("suivre un héros passe par le serveur (ADR 0256)", () => {
  it("accepté dès son palier, gardé, compté une fois, et le même ordre rejoué ne change rien", async () => {
    const { deps, repo } = await world();
    const reply = await handleOrder(deps, ALICE, body(1, FOLLOW));
    expect(reply).toMatchObject({ status: "done", outcome: { ok: true } });
    expect((await stateOf(repo, ALICE)).heroes.essences).toMatchObject({ followed: HERO });
    expect(heroMeasures(body(1, FOLLOW), reply)).toEqual([{ measure: "hero:followed", amount: 1 }]);
    const again = await handleOrder(deps, ALICE, body(1, FOLLOW));
    expect(heroMeasures(body(1, FOLLOW), again)).toEqual([]);
    const none = body(2, { type: "followHero", hero: null });
    const left = await handleOrder(deps, ALICE, none);
    expect(left).toMatchObject({ status: "done", outcome: { ok: true } });
    expect(heroMeasures(none, left)).toEqual([]);
    expect((await stateOf(repo, ALICE)).heroes.essences).toMatchObject({ followed: null });
  });

  it("refusé avant son palier, pour un Mythique, et pour un héros inconnu", async () => {
    const young = atTier(OPEN - 1);
    const early = await world(NOW - (OPENS_ON_DAY - 2) * DAY_MS, null, {
      alice: young,
      bob: young,
    });
    expect(await handleOrder(early.deps, ALICE, body(1, FOLLOW))).toMatchObject({
      outcome: { ok: false, error: "locked" },
    });
    const { deps } = await world();
    const mythic: Order = { type: "followHero", hero: "heros-megalodon" };
    expect(await handleOrder(deps, ALICE, body(1, mythic))).toMatchObject({
      outcome: { ok: false, error: "tooRare" },
    });
    const unknown = { orderId: id(2), order: { type: "followHero", hero: "heros-dragon" } };
    expect((await handleOrder(deps, ALICE, unknown)).status).toBe("invalid");
  });
});

async function fought(friends: boolean) {
  const { deps, repo, war, time, alice0, bob0 } = await world();
  if (friends) war.befriend(BOB, ALICE);
  await handleOrder(deps, ALICE, body(1, FOLLOW));
  const rival = `o:${String(bob0.slot)}`;
  const raid: Order = { type: "sendRaid", rival, party: partyOf({ hunter: 60 }) };
  expect(await handleOrder(deps, ALICE, body(2, raid))).toMatchObject({ outcome: { ok: true } });
  const sortie = (await stateOf(repo, ALICE)).sorties.find((one) => one.type === "raid");
  if (sortie?.type !== "raid") throw new Error("attaque attendue");
  time.now = sortie.resolveAt;
  await handleState(deps, BOB);
  const hurt = await stateOf(repo, BOB);
  const due = attackToAvenge(hurt, `o:${String(alice0.slot)}`, true, time.now);
  time.now = sortie.returnsAt;
  await handleState(deps, ALICE);
  return { alice: await stateOf(repo, ALICE), due, at: sortie.resolveAt };
}

describe("les essences d'un combat entre humains, joué par le serveur", () => {
  it("la cible peut se venger ; l'attaquant, payé au retour, le lit dans son rapport", async () => {
    const { alice, due, at } = await fought(false);
    expect(due).toBe(at);
    expect(cells(alice)).toBe(gains.newFoe.essences);
    expect(alice.reports[0]?.essences).toEqual({
      hero: HERO,
      gains: { newFoe: gains.newFoe.essences },
      waiting: 0,
    });
  });

  it("entre amis, rien : ni essences, ni vengeance", async () => {
    const { alice, due } = await fought(true);
    expect(due).toBeNull();
    expect(cells(alice)).toBe(0);
    expect(alice.reports[0]).toMatchObject({ kind: "raid", won: true });
    expect(alice.reports[0]?.essences).toBeUndefined();
  });
});
