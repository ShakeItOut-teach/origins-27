import {
  DAY_MS,
  cellDistance,
  cellIn,
  createPlayer,
  deserializeState,
  guestCell,
  humanCard,
  oceanRivals,
  partyOf,
  playerCell,
  ranking,
  readCrowd,
  withCrowd,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, SEASON_DAYS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { createMemoryRepository } from "./memory";
import { INFO, setup, START } from "./router-setup";
import { handleOrder, handleState } from "./service";
import { ALICE, AS_BORN, BOB, SEASON, id, stateOf, world } from "./war.fixture";

const GUEST = 503;
const ORGANISMS = BALANCE.world.organisms;

const asGuest = (host: PlayerState) => (state: PlayerState) => {
  const seated = withCrowd({ ...state, slot: GUEST }, { cards: [humanCard(host)] });
  return { ...seated, place: guestCell(seated, playerCell(host)) };
};

async function withGuest() {
  const { alice0 } = await world();
  return world(undefined, null, { alice: AS_BORN, bob: asGuest(alice0) });
}

const raidOn = (target: PlayerState, hunters: number) => ({
  type: "sendRaid" as const,
  rival: `o:${String(target.slot)}`,
  party: partyOf({ hunter: hunters }),
});

describe("un invité joue par le serveur comme les autres", () => {
  it("il naît à sa place d'invité, sur sa case à lui, et la garde", async () => {
    const repo = createMemoryRepository();
    const now = SEASON + 12 * DAY_MS;
    const host = createPlayer(3, SEASON, now, { worldSeed: 27, slot: 4 });
    const deps = {
      repo: { ...repo, nextSlot: () => Promise.resolve(GUEST) },
      crowd: () => Promise.resolve({ cards: [humanCard(host)] }),
      clock: () => now,
      newSeed: () => 1,
      seasonStart: SEASON,
      worldSeed: 27,
    };
    expect(await handleState(deps, BOB)).toMatchObject({ status: "done", created: true });
    await handleState(deps, BOB);
    const born = await stateOf(repo, BOB);
    expect(born.slot).toBe(GUEST);
    expect(playerCell(born)).toEqual(cellIn(27, GUEST, 0));
  });

  it("son hôte l'attaque là où il est, et l'invité lit le combat", async () => {
    const { repo, war, time, deps } = await withGuest();
    const guest = await stateOf(repo, BOB);
    const alice = await stateOf(repo, ALICE);
    expect(guest.place).not.toBeNull();
    expect(cellDistance(playerCell(alice), playerCell(guest))).toBeGreaterThanOrEqual(
      BALANCE.ocean.friend.nearCells,
    );
    const sent = await handleOrder(deps, ALICE, { orderId: id(1), order: raidOn(guest, 60) });
    expect(sent).toMatchObject({ status: "done", outcome: { ok: true } });
    const record = war.attacks()[0]?.record;
    if (record === undefined) throw new Error("attaque attendue");
    time.now = record.resolveAt + 1000;
    await handleState(deps, BOB);
    expect(war.attacks()[0]?.summary?.fought).toBe(true);
    const { reports } = await stateOf(repo, BOB);
    expect(reports.find(({ kind }) => kind === "defense")?.battle?.foeAt).toEqual(
      playerCell(alice),
    );
  });

  it("l'invité attaque son hôte, qui se défend", async () => {
    const { repo, war, time, deps } = await withGuest();
    const alice = await stateOf(repo, ALICE);
    const sent = await handleOrder(deps, BOB, { orderId: id(1), order: raidOn(alice, 10) });
    expect(sent).toMatchObject({ status: "done", outcome: { ok: true } });
    const record = war.attacks()[0]?.record;
    if (record === undefined) throw new Error("attaque attendue");
    time.now = record.resolveAt + 1000;
    await handleState(deps, ALICE);
    expect(war.attacks()[0]?.summary?.fought).toBe(true);
  });

  it("une place d'invité vide ne s'attaque pas, et rien n'est dépensé", async () => {
    const { repo, war, deps, bob0 } = await world();
    const before = await stateOf(repo, ALICE);
    const order = raidOn({ ...bob0, slot: GUEST }, 60);
    const reply = await handleOrder(deps, ALICE, { orderId: id(1), order });
    expect(reply).toMatchObject({ status: "done", outcome: { ok: false, error: "unknownRival" } });
    expect((await stateOf(repo, ALICE)).troops).toEqual(before.troops);
    expect(war.attacks()).toHaveLength(0);
  });
});

describe("la porte d'entrée sert un océan de cinq cent dix", () => {
  it("la dernière vitrine d'invité arrive jusqu'au joueur, qui se classe avec elle", async () => {
    const t = setup();
    const { alice0 } = await world();
    const cards = Array.from({ length: BALANCE.world.guests }, (_, index) =>
      humanCard({ ...alice0, slot: ORGANISMS + index }),
    );
    t.db.answer("lire_foule_du_monde", (args) => ({
      cards: cards.slice(0, Math.max(0, Number(args.p_taille) - ORGANISMS)),
      taken: {},
    }));
    const reply = await t.post("etat", { info: INFO });
    const body = reply.body as { state: { crowd: unknown } };
    const state = withCrowd(
      deserializeState(JSON.stringify(body.state)),
      readCrowd(body.state.crowd),
    );
    expect(oceanRivals(state).some((rival) => rival.id === "o:509")).toBe(true);
    expect(ranking(state, "power").rows).toHaveLength(ORGANISMS + BALANCE.world.guests);
    expect(t.logs).toEqual([]);
  });

  it("après la fermeture, la partie d'un invité est figée comme les autres", async () => {
    const t = setup();
    t.db.answer("accueillir_joueur", () => ({ place: GUEST, naissance: "invite", hote: null }));
    await t.post("etat", { info: INFO });
    const stored = t.states.get("10000000-0000-4000-8000-000000000001");
    if (stored === undefined) throw new Error("partie attendue");
    t.time.now = START + SEASON_DAYS * DAY_MS + 3_600_000;
    t.db.answer("prendre_lot_a_figer", () => ({
      monde: 1,
      lot: [
        {
          joueur: "10000000-0000-4000-8000-000000000001",
          place: GUEST,
          prisLe: START,
          etat: stored.etat,
          version: 1,
        },
      ],
    }));
    expect((await t.post("etat", { info: INFO })).status).toBe(200);
    const [written] = t.db.argsOf("ecrire_lot_fige") as { p_lignes: { etat: PlayerState }[] }[];
    expect(written?.p_lignes).toHaveLength(1);
    expect(written?.p_lignes[0]?.etat.slot).toBe(GUEST);
    expect(t.logs).toEqual([]);
  });
});
