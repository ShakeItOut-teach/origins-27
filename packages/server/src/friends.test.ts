import {
  cellDistance,
  cellIn,
  createPlayer,
  deserializeState,
  humanCard,
  playerCell,
} from "@o27/core";
import type { OceanCell, PlayerState } from "@o27/core";
import { BALANCE, FRIENDS, HEROES } from "@o27/data";
import { describe, expect, it } from "vitest";
import { INFO, NOW, ORDER_ID, START, setup } from "./router-setup";

const CODE = "ABC234";
const HOST_SLOT = 7;
const BIRTH = ["accueillir_joueur", "prendre_place_ami"] as const;
const { nearCells, farCells } = BALANCE.ocean.friend;
const { organisms: ORGANISMS, guests: GUESTS } = BALANCE.world;
const WITH_GIFT = HEROES.arrivalChests + FRIENDS.inviteeChests;
const host = createPlayer(3, START, NOW, { worldSeed: 27, slot: HOST_SLOT });

type Seat = (places: readonly number[], guests: readonly number[]) => unknown;
interface Asked {
  readonly p_code: string | null;
  readonly p_places: number[];
  readonly p_numeros: number[];
}

const inOcean = (place: number) => ({ place, naissance: "ocean", hote: HOST_SLOT });

const cells = (state: PlayerState, cell: OceanCell = playerCell(host)) =>
  cellDistance(cell, playerCell(state));

function linked(seat: Seat, found: unknown = { monde: 2, place: HOST_SLOT }) {
  const t = setup();
  const base = { written: null as unknown, lost: 0 };
  t.db.answer("lire_hote_ami", () => found);
  const seated = (args: Readonly<Record<string, unknown>>): unknown => {
    const { p_code, p_places, p_numeros } = args as unknown as Asked;
    if (base.written === null && p_code === null) return { place: 0, naissance: null, hote: null };
    t.worlds.set("10000000-0000-4000-8000-000000000001", 2);
    base.written ??= seat(p_places, p_numeros);
    if (base.lost > 0) {
      base.lost -= 1;
      throw new Error("réponse perdue");
    }
    return base.written;
  };
  for (const name of BIRTH) t.db.answer(name, seated);
  t.db.answer("prendre_place", () => (base.written as { place?: number } | null)?.place ?? 0);
  t.db.answer("lire_foule_du_monde", () => ({ cards: [humanCard(host)], taken: {} }));
  const visit = async (ami: unknown = CODE) => {
    const reply = await t.post("etat", { info: INFO, ami });
    await t.settle();
    const body = reply.body as { state: unknown; friend?: string; created: boolean };
    const state: PlayerState = deserializeState(JSON.stringify(body.state));
    return { ...body, status: reply.status, state };
  };
  const asked = () => t.db.argsOf("accueillir_joueur") as Asked[];
  const counted = () =>
    (t.db.argsOf("noter_gestes") as { p_gestes: unknown }[]).map(({ p_gestes }) => p_gestes);
  return { ...t, base, visit, asked, counted };
}

describe("naître par le lien d'un ami", () => {
  it("l'invité prend la place que donne la base, de 25 à 60 cases, avec son coffre", async () => {
    const t = linked((places) => inOcean(places[0] ?? -1));
    const { state, status, friend, created } = await t.visit();
    expect({ status, friend, created }).toEqual({ status: 200, friend: "near", created: true });
    const [asked] = t.asked();
    expect(state.slot).toBe(asked?.p_places[0]);
    const distance = cellDistance(playerCell(host), playerCell(state));
    expect(distance).toBeGreaterThanOrEqual(nearCells);
    expect(distance).toBeLessThanOrEqual(farCells);
    expect(state.heroes.chests).toBe(WITH_GIFT);
    expect(state.heroes.arrival).toBe(HEROES.arrivalChests);
    expect(t.names()).not.toContain("prendre_place");
    expect(t.logs).toEqual([]);
  });

  it("la base reçoit le joueur, le code, toutes les places et les chiffres de data", async () => {
    const t = linked((places) => inOcean(places[0] ?? -1));
    await t.visit();
    expect(t.db.argsOf("lire_hote_ami")).toEqual([
      { p_saison: 1, p_joueur: "10000000-0000-4000-8000-000000000001", p_code: CODE },
    ]);
    const [asked] = t.asked();
    expect(asked).toMatchObject({
      p_saison: 1,
      p_joueur: "10000000-0000-4000-8000-000000000001",
      p_taille: ORGANISMS,
      p_invites: GUESTS,
      p_amis: FRIENDS.maxFriends,
      p_code: CODE,
    });
    expect(new Set(asked?.p_places).size).toBe(ORGANISMS - 1);
    expect(new Set(asked?.p_numeros).size).toBe(GUESTS);
    expect(t.db.argsOf("lire_foule_du_monde")[0]).toMatchObject({ p_monde: 2 });
  });

  it("les places demandées sont autour de la vraie case de l'hôte, même à la place 0", async () => {
    const t = linked((places) => ({ ...inOcean(places[0] ?? -1), hote: 0 }), {
      monde: 2,
      place: 0,
    });
    const moved: PlayerState = { ...host, slot: 0, place: cellIn(27, 71, 0) };
    expect(cellDistance(cellIn(27, 0, 0), playerCell(moved))).toBeGreaterThan(2 * farCells);
    t.db.answer("lire_foule_du_monde", () => ({ cards: [humanCard(moved)], taken: {} }));
    await t.visit();
    for (const slot of (t.asked()[0]?.p_places ?? []).slice(0, 5)) {
      const distance = cellDistance(playerCell(moved), cellIn(27, slot, 0));
      expect(distance).toBeGreaterThanOrEqual(nearCells);
      expect(distance).toBeLessThanOrEqual(farCells);
    }
  });

  it("l'océan plein, il prend une place d'invité et naît sur une case près de son ami", async () => {
    const t = linked((_, guests) => ({ ...inOcean(guests[0] ?? -1), naissance: "invite" }));
    const { state, friend } = await t.visit();
    expect(friend).toBe("guest");
    expect(state.slot).toBe(ORGANISMS);
    expect(playerCell(state)).not.toEqual(cellIn(27, state.slot, 0));
    const distance = cellDistance(playerCell(host), playerCell(state));
    expect(distance).toBeGreaterThanOrEqual(nearCells);
    expect(distance).toBeLessThanOrEqual(farCells);
  });

  it.each([
    ["plein", "full"],
    ["ailleurs", "elsewhere"],
  ])("né dans un autre océan (%s), il a son coffre", async (naissance, friend) => {
    const t = linked(() => ({ place: 12, naissance, hote: null }));
    const visit = await t.visit();
    expect(visit.friend).toBe(friend);
    expect(visit.state.slot).toBe(12);
    expect(visit.state.heroes.chests).toBe(WITH_GIFT);
  });

  it("qui invite n'a pas de place dans la saison : aucune place n'est demandée près de lui", async () => {
    const t = linked(() => ({ place: 3, naissance: "ailleurs", hote: null }), {
      monde: null,
      place: null,
    });
    const { friend } = await t.visit();
    expect(friend).toBe("elsewhere");
    expect(t.asked()[0]).toMatchObject({ p_places: [], p_numeros: [] });
  });

  it("chaque arrivée est comptée une fois, sans le joueur, à moins de 25 cases aussi", async () => {
    const t = linked((places) => inOcean(places.at(-1) ?? -1));
    const { friend, state } = await t.visit();
    expect(cells(state)).toBeLessThan(nearCells);
    expect(friend).toBe("close");
    await t.visit();
    expect(t.counted()).toEqual([{ friendBornClose: 1 }]);
    expect(JSON.stringify(t.db.argsOf("noter_gestes"))).not.toContain(
      "10000000-0000-4000-8000-000000000001",
    );
  });

  it("au-delà de 60 cases, il est né loin", async () => {
    const beyond = (slot: number) => cellDistance(playerCell(host), cellIn(27, slot, 0)) > farCells;
    const t = linked((places) => inOcean(places.find(beyond) ?? -1));
    const { friend, state } = await t.visit();
    expect(cells(state)).toBeGreaterThan(farCells);
    expect(friend).toBe("far");
    expect(t.counted()).toEqual([{ friendBornFar: 1 }]);
  });

  it("l'hôte monté d'une zone : la distance comptée est celle des deux vraies cases", async () => {
    const t = linked((places) => inOcean(places[0] ?? -1));
    const risen: PlayerState = { ...host, zone: 1 };
    t.db.answer("lire_foule_du_monde", () => ({ cards: [humanCard(risen)], taken: {} }));
    const { friend, state } = await t.visit();
    expect(cells(state, playerCell(risen))).toBeGreaterThan(farCells);
    expect(friend).toBe("far");
    expect(t.counted()).toEqual([{ friendBornFar: 1 }]);
  });

  it("sa case prise, il s'installe à côté : la distance comptée est celle d'après", async () => {
    const taken = 444;
    const t = linked(() => inOcean(taken));
    const squatter = createPlayer(4, START, NOW, { worldSeed: 27, slot: 499 });
    const there = { ...squatter, place: cellIn(27, taken, 0) };
    t.db.answer("lire_foule_du_monde", () => ({ cards: [humanCard(host), humanCard(there)] }));
    const { friend, state } = await t.visit();
    expect(cellDistance(playerCell(host), cellIn(27, taken, 0))).toBeLessThanOrEqual(farCells);
    expect(cells(state)).toBeGreaterThan(farCells);
    expect(friend).toBe("far");
  });

  it("l'hôte parti entre-temps : le coffre est là, aucune distance n'est inventée", async () => {
    const t = linked(() => ({ ...inOcean(9), hote: null }));
    const { friend, state } = await t.visit();
    expect(friend).toBeUndefined();
    expect(state.heroes.chests).toBe(WITH_GIFT);
    expect(t.counted()).toEqual([]);
  });
});

describe("l'invitation écrite en base n'est jamais perdue", () => {
  it("la réponse de accueillir_joueur se perd après l'écriture : l'invité garde sa place et son coffre", async () => {
    const t = linked((places) => inOcean(places[0] ?? -1));
    t.base.lost = 1;
    const { friend, state } = await t.visit();
    expect(friend).toBe("near");
    expect(state.slot).toBe(t.asked()[0]?.p_places[0]);
    expect(state.heroes.chests).toBe(WITH_GIFT);
    expect(t.asked()).toHaveLength(1);
    const again = t.db.argsOf("prendre_place_ami");
    expect(again).toHaveLength(1);
    expect(t.asked()[0]).toMatchObject(again[0] as object);
    expect(Object.keys(again[0] as object)).toHaveLength(8);
    expect(t.names()).not.toContain("prendre_place");
    expect(t.logs).toHaveLength(1);
  });

  it("le compte des amis en panne à la naissance : l'invité garde son invitation et son coffre", async () => {
    const t = linked((places) => inOcean(places[0] ?? -1));
    t.db.fail("accueillir_joueur", { message: "panne" });
    const { friend, state } = await t.visit();
    expect(friend).toBe("near");
    expect(state.slot).toBe(t.asked()[0]?.p_places[0]);
    expect(state.heroes.chests).toBe(WITH_GIFT);
    expect(t.names()).not.toContain("prendre_place");
    expect(t.logs).toEqual([{ message: "panne" }]);
  });

  it("deux réponses perdues : il entre à la place écrite, sans coffre, avec deux lignes au journal", async () => {
    const t = linked((places) => inOcean(places[0] ?? -1));
    t.base.lost = 2;
    const { friend, state } = await t.visit();
    expect(friend).toBeUndefined();
    expect(state.slot).toBe(t.asked()[0]?.p_places[0]);
    expect(state.heroes.chests).toBe(HEROES.arrivalChests);
    expect(t.logs).toHaveLength(2);
  });

  it("la place prise par le lien, la partie créée par une demande sans lien : le coffre est là", async () => {
    const t = linked(() => inOcean(0));
    t.base.written = { place: ORGANISMS, naissance: "invite", hote: HOST_SLOT };
    const { friend, state } = await t.visit(null);
    expect(t.names()).not.toContain("lire_hote_ami");
    expect({ friend, slot: state.slot }).toEqual({ friend: "guest", slot: ORGANISMS });
    expect(state.heroes.chests).toBe(WITH_GIFT);
    expect(cells(state)).toBeGreaterThanOrEqual(nearCells);
    expect(cells(state)).toBeLessThanOrEqual(farCells);
  });

  it("la place prise par le lien, la partie créée par un ordre : le coffre est là, et compté", async () => {
    const t = linked(() => inOcean(0));
    t.base.written = { place: ORGANISMS, naissance: "invite", hote: HOST_SLOT };
    const order = { type: "harvest", taps: 1 };
    const reply = await t.post("ordre", { orderId: ORDER_ID, order });
    await t.settle();
    const body = reply.body as { state: unknown };
    const state = deserializeState(JSON.stringify(body.state));
    expect(state.heroes.chests).toBe(WITH_GIFT);
    expect(cells(state)).toBeGreaterThanOrEqual(nearCells);
    expect(cells(state)).toBeLessThanOrEqual(farCells);
    expect(t.counted()).toContainEqual({ friendBornGuest: 1 });
  });
});

describe("un lien n'empêche jamais d'entrer", () => {
  const plain = async (t: ReturnType<typeof linked>, ami?: unknown) => {
    const { state, status, friend } = await t.visit(ami);
    expect({ status, friend, slot: state.slot }).toEqual({
      status: 200,
      friend: undefined,
      slot: 0,
    });
    expect(state.heroes.chests).toBe(HEROES.arrivalChests);
  };

  it.each(["", "abc234", "ABC23O", 42, null, { code: CODE }])("code abîmé : %j", async (ami) => {
    const t = linked(() => inOcean(9));
    await plain(t, ami);
    expect(t.names()).not.toContain("lire_hote_ami");
  });

  it("code inconnu, ou le sien", async () => {
    const t = linked(() => inOcean(9), null);
    await plain(t);
    expect(t.asked()).toMatchObject([{ p_code: null, p_places: [], p_numeros: [] }]);
  });

  it("compte ancien : la base donne sa place, sans invitation ni coffre", async () => {
    await plain(linked(() => ({ place: 0, naissance: null, hote: null })));
  });

  it("code qui cesse de marcher pendant l'arrivée : la place reste, même d'invité, sans coffre", async () => {
    const t = linked((_, guests) => ({ place: guests[0], naissance: null, hote: null }));
    const { state, status, friend } = await t.visit();
    expect({ status, friend, slot: state.slot }).toEqual({
      status: 200,
      friend: undefined,
      slot: ORGANISMS,
    });
    expect(state.heroes.chests).toBe(HEROES.arrivalChests);
    expect(JSON.stringify(t.counted())).not.toContain("friendBorn");
    expect(t.logs).toEqual([]);
  });

  it.each([[["lire_hote_ami"]], [BIRTH]])(
    "%j en panne : journal, puis place ordinaire",
    async (names) => {
      const t = linked(() => inOcean(9));
      for (const name of names) t.db.fail(name, { message: "panne" });
      await plain(t);
      expect(t.logs).toEqual(names.map(() => ({ message: "panne" })));
    },
  );

  it.each([
    [["lire_hote_ami"], { monde: 0, place: 3 }],
    [["lire_hote_ami"], { monde: 1, place: null }],
    [BIRTH, { place: 3, naissance: "toString", hote: null }],
    [BIRTH, { place: 3, naissance: "autre", hote: null }],
    [BIRTH, { place: -1, naissance: "ocean", hote: null }],
    [BIRTH, { place: 3, naissance: "ocean", hote: "x" }],
  ])("%j illisible %j : journal, puis place ordinaire", async (names, value) => {
    const t = linked(() => inOcean(9));
    for (const name of names) t.db.answer(name, () => value);
    await plain(t);
    expect(t.logs).toHaveLength(names.length);
  });

  it("une partie déjà là s'ouvre telle quelle, sans lire le lien", async () => {
    const t = linked(() => inOcean(9));
    await t.visit(null);
    const { friend, created, state } = await t.visit();
    expect({ friend, created, slot: state.slot }).toEqual({
      friend: undefined,
      created: false,
      slot: 0,
    });
    expect(t.names()).not.toContain("lire_hote_ami");
  });

  it("deux onglets ensemble : une seule partie, un seul coffre", async () => {
    const t = linked(() => inOcean(9));
    const [one, two] = await Promise.all([t.visit(), t.visit()]);
    expect([one.created, two.created].filter(Boolean)).toHaveLength(1);
    for (const { state } of [one, two]) {
      expect(state.slot).toBe(9);
      expect(state.heroes.chests).toBe(WITH_GIFT);
    }
  });
});
