import { DAY_MS, createPlayer, deserializeState, serializeState, visiblePlaces } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { GESTURE_KEEP_DAYS, GESTURE_MAX, elementTier } from "@o27/data";
import { describe, expect, it } from "vitest";
import { INFO, NOW, START, setup } from "./router-setup";

const FRIENDS_TIER = elementTier("friends");

const PLAYER = "10000000-0000-4000-8000-000000000001";
const TAKE = { type: "takeFriendChests" };
const OWNED = 3;
const DAY = new Date(NOW).toISOString().slice(0, 10);
const RULES = { p_palier: 4, p_payes: 30, p_coffres: 1, p_dixieme: 10, p_bonus: 10 };
const FAILURE = { message: "panne" };
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

function player(tier: number): PlayerState {
  const born = createPlayer(7, START, NOW, { worldSeed: 27, slot: 3 });
  return {
    ...born,
    tier,
    heroes: tier < FRIENDS_TIER ? born.heroes : { ...born.heroes, arrival: 0, chests: OWNED },
  };
}

function served(earned: number, tier: number = FRIENDS_TIER, more: Partial<PlayerState> = {}) {
  const t = setup();
  const code = { earned, taken: 0 };
  const etat = JSON.parse(serializeState({ ...player(tier), ...more })) as unknown;
  t.states.set(PLAYER, { etat, version: 1 });
  t.db.answer("coffres_ami", () => code.earned - code.taken);
  const write = (args: Readonly<Record<string, unknown>>): boolean => {
    const chests = Number(args.p_coffres);
    if (code.earned - code.taken < chests || !t.write(args)) return false;
    code.taken += chests;
    return true;
  };
  t.db.answer("enregistrer_coffres_ami", write);
  const take = async (n: number, order: object = TAKE) =>
    (await t.post("ordre", { orderId: id(n), order })).body;
  const chests = () =>
    deserializeState(JSON.stringify(t.states.get(PLAYER)?.etat ?? null)).heroes.chests;
  const gestures = async () => {
    await t.settle();
    return t.db.argsOf("noter_gestes");
  };
  return { ...t, code, write, take, chests, gestures };
}

const noted = (gestures: object, tier: number = FRIENDS_TIER) => ({
  p_jour: DAY,
  p_palier: tier,
  p_gestes: gestures,
  p_plafond: GESTURE_MAX,
  p_garder_jours: GESTURE_KEEP_DAYS,
});

const DONE = { status: "done", outcome: { ok: true } };
const refused = (error: string) => ({ status: "done", outcome: { ok: false, error } });

describe("prendre les coffres d'ami, par le serveur", () => {
  it("tout ce qui reste, écrit avec la partie en un seul appel, et compté", async () => {
    const t = served(12);
    expect(await t.take(1)).toMatchObject(DONE);
    expect({ chests: t.chests(), taken: t.code.taken }).toEqual({ chests: OWNED + 12, taken: 12 });
    expect(t.db.argsOf("coffres_ami")).toEqual([{ p_joueur: PLAYER }]);
    expect(t.db.argsOf("enregistrer_coffres_ami")).toMatchObject([
      { p_joueur: PLAYER, p_saison: 1, p_version_attendue: 1, p_ordre: id(1), p_coffres: 12 },
    ]);
    expect(t.names()).not.toContain("enregistrer");
    expect(await t.gestures()).toEqual([noted({ friendChestsTaken: 12 })]);
  });

  it("la récolte automatique qui repart sur le même ordre n'efface pas le compte", async () => {
    const autoNext = visiblePlaces(27, 3)[0]?.id ?? null;
    const waiting = { autoHarvest: true, autoNext, firstHour: null, energyAt: NOW };
    const t = served(12, FRIENDS_TIER, waiting);
    const reply = await t.take(1);
    expect(reply).toMatchObject(DONE);
    expect(JSON.stringify(reply)).toContain("expeditionSent");
    expect(await t.gestures()).toEqual([noted({ friendChestsTaken: 12 })]);
  });

  it("un ordre rejoué rend sa première réponse, sans rien reprendre ni recompter", async () => {
    const t = served(4);
    const first = await t.take(1);
    t.code.earned += 5;
    const again = (await t.take(1)) as { outcome: unknown };
    expect(again).toMatchObject({ ...DONE, replayed: true });
    expect(again.outcome).toEqual((first as { outcome: unknown }).outcome);
    expect({ chests: t.chests(), taken: t.code.taken }).toEqual({ chests: OWNED + 4, taken: 4 });
    expect(await t.gestures()).toHaveLength(1);
  });

  it("deux prises ensemble : une seule prend, l'autre n'a plus rien", async () => {
    const t = served(6);
    const replies = await Promise.all([t.take(1), t.take(2)]);
    expect(t.db.argsOf("enregistrer_coffres_ami")).toMatchObject([
      { p_version_attendue: 1, p_coffres: 6 },
      { p_version_attendue: 1, p_coffres: 6 },
    ]);
    expect(replies).toContainEqual(expect.objectContaining(refused("noChest")));
    expect(replies.filter((reply) => JSON.stringify(reply).includes('"ok":true'))).toHaveLength(1);
    expect({ chests: t.chests(), taken: t.code.taken }).toEqual({ chests: OWNED + 6, taken: 6 });
  });

  it("un ami compté entre la lecture et l'écriture d'une prise reste à prendre", async () => {
    const t = served(2);
    t.db.answer("enregistrer_coffres_ami", (args) => {
      if (t.code.taken === 0) t.code.earned += 1;
      return t.write(args);
    });
    await t.take(1);
    expect({ chests: t.chests(), ...t.code }).toEqual({ chests: OWNED + 2, earned: 3, taken: 2 });
    expect(await t.take(2)).toMatchObject(DONE);
    expect({ chests: t.chests(), ...t.code }).toEqual({ chests: OWNED + 3, earned: 3, taken: 3 });
  });

  it("une partie écrite entre-temps : la prise recommence, et ne donne qu'une fois", async () => {
    const t = served(2);
    let moved = false;
    t.db.answer("enregistrer_coffres_ami", (args) => {
      const row = t.states.get(PLAYER);
      if (!moved && row !== undefined) t.states.set(PLAYER, { ...row, version: row.version + 1 });
      moved = true;
      return t.write(args);
    });
    expect(await t.take(1)).toMatchObject(DONE);
    expect(t.db.argsOf("enregistrer_coffres_ami")).toHaveLength(2);
    expect({ chests: t.chests(), taken: t.code.taken }).toEqual({ chests: OWNED + 2, taken: 2 });
  });

  it.each([
    ["avant le palier des amis", 5, FRIENDS_TIER - 1, "locked"],
    ["sans rien à prendre", 0, FRIENDS_TIER, "noChest"],
  ])("refusé %s, sans toucher aux coffres", async (_, earned, tier, error) => {
    const t = served(earned, tier);
    const held = player(tier).heroes.chests;
    expect(await t.take(1)).toMatchObject(refused(error));
    expect({ chests: t.chests(), taken: t.code.taken }).toEqual({ chests: held, taken: 0 });
    expect(t.names()).not.toContain("enregistrer_coffres_ami");
    expect(await t.gestures()).toEqual([]);
  });

  it("le nombre ne vient jamais de l'appareil", async () => {
    const t = served(1);
    for (const extra of [{ count: 99 }, { friendChests: 99 }, { chests: 1 }]) {
      expect(await t.take(1, { ...TAKE, ...extra })).toEqual({ status: "invalid" });
    }
    expect(t.names()).not.toContain("coffres_ami");
  });

  it.each(["coffres_ami", "enregistrer_coffres_ami"])(
    "%s en panne : 500, rien d'écrit, et le même ordre renvoyé prend tout",
    async (name) => {
      const t = served(3);
      t.db.fail(name, FAILURE);
      const reply = await t.post("ordre", { orderId: id(1), order: TAKE });
      expect(reply.status).toBe(500);
      expect(t.chests()).toBe(OWNED);
      expect(t.logs).toEqual([FAILURE]);
      t.db.answer("coffres_ami", () => t.code.earned - t.code.taken);
      t.db.answer("enregistrer_coffres_ami", t.write);
      expect(await t.take(1)).toMatchObject(DONE);
      expect(t.chests()).toBe(OWNED + 3);
    },
  );

  it.each([null, -1, 1.5, "3"])("un nombre illisible (%j) n'est jamais donné", async (value) => {
    const t = served(3);
    t.db.answer("coffres_ami", () => value);
    expect((await t.post("ordre", { orderId: id(1), order: TAKE })).status).toBe(500);
    expect(t.chests()).toBe(OWNED);
  });

  it("un autre ordre ne lit pas les coffres d'ami", async () => {
    const t = served(3);
    await t.take(1, { type: "harvest", taps: 1 });
    expect(t.names()).not.toContain("coffres_ami");
    expect(t.names()).not.toContain("enregistrer_coffres_ami");
  });
});

const COUNTED = { amis: 2, meme_adresse: 1, dixieme: true, trentieme: false, palier: 7 };

describe("une visite dit les coffres d'ami à prendre", () => {
  const visit = async (t: ReturnType<typeof served>) => t.post("etat", { info: INFO });

  it("celui tout juste gagné compris : elle compte d'abord, elle lit ensuite", async () => {
    const t = served(0);
    t.db.answer("compter_amis", () => {
      t.code.earned = 12;
      return COUNTED;
    });
    expect((await visit(t)).body).toMatchObject({ status: "done", friendChests: 12 });
  });

  it("rien à prendre, ou avant le palier des amis : le champ n'y est pas", async () => {
    expect((await visit(served(0))).body).not.toHaveProperty("friendChests");
    const young = served(5, FRIENDS_TIER - 1);
    expect((await visit(young)).body).not.toHaveProperty("friendChests");
    expect(young.names()).not.toContain("coffres_ami");
  });

  it("une lecture en panne ne coûte pas la visite", async () => {
    const t = served(3);
    t.db.fail("coffres_ami", FAILURE);
    const { status, body } = await visit(t);
    expect(status).toBe(200);
    expect(body).toHaveProperty("friendChests", null);
    expect(t.logs).toEqual([FAILURE]);
  });
});

describe("compter les amis arrivés au palier 4", () => {
  const page = { code: "ABC234", comptes: 10, payes: 10, coffres: 20, amis: [], nouvelles: [] };
  const visits = [
    ["une visite", "etat", { info: INFO }],
    ["l'ouverture de la page", "amis", {}],
  ] as const;

  it.each(visits)("%s compte avec les chiffres de data, et le mesure", async (_, route, body) => {
    const t = served(0);
    t.db.answer("compter_amis", () => COUNTED);
    t.db.answer("lire_amis", () => page);
    expect((await t.post(route, body)).status).toBe(200);
    expect(t.db.argsOf("compter_amis")).toEqual([{ p_saison: 1, p_joueur: PLAYER, ...RULES }]);
    const totals = { friendCounted: 2, friendSameAddress: 1, friendTenth: 1 };
    expect(await t.gestures()).toContainEqual(noted(totals, 7));
  });

  it("le bonus de deux comptes réunis, sans ami nouveau : seul le dixième est mesuré", async () => {
    const t = served(0);
    t.db.answer("compter_amis", () => ({ ...COUNTED, amis: 0, meme_adresse: 0 }));
    expect((await t.post("etat", { info: INFO })).status).toBe(200);
    expect(await t.gestures()).toEqual([noted({ friendTenth: 1 }, 7)]);
  });

  it.each(visits)("%s avant le palier 4 ne compte rien", async (_, route, body) => {
    const t = served(0, FRIENDS_TIER - 1);
    expect((await t.post(route, body)).status).toBe(200);
    expect(t.names()).not.toContain("compter_amis");
  });

  it.each(visits)("%s répond quand le compte est en panne ou illisible", async (_, route, body) => {
    const t = served(0);
    t.db.answer("lire_amis", () => page);
    t.db.fail("compter_amis", FAILURE);
    expect((await t.post(route, body)).status).toBe(200);
    t.db.answer("compter_amis", () => ({ amis: "2" }));
    expect((await t.post(route, body)).status).toBe(200);
    expect(t.logs).toHaveLength(2);
    expect(await t.gestures()).toEqual([]);
  });

  it("la page compte avant de lire : le coffre tout juste gagné s'y voit", async () => {
    const t = served(0);
    let counted = 0;
    t.db.answer("compter_amis", () => {
      counted = 1;
      return COUNTED;
    });
    const friend = { numero: 4, nom: "Vorticella", portrait: null, place: null, zone: null };
    t.db.answer("lire_amis", () => ({
      ...page,
      comptes: counted,
      coffres: counted,
      amis: [
        { ...friend, compte: true },
        { ...friend, numero: 5, compte: false },
        { ...friend, numero: 6, compte: null },
      ],
    }));
    const { body } = await t.post("amis", {});
    expect(body).toMatchObject({ counted: 1, chests: 1 });
    const { friends } = body as { friends: { id: number; counted?: boolean }[] };
    expect(friends.map((one) => [one.id, one.counted])).toEqual([
      [4, true],
      [5, false],
      [6, undefined],
    ]);
  });

  it("un compte de plus de cent amis d'un coup est mesuré, plafonné comme les autres gestes", async () => {
    const t = served(0);
    const many = { ...COUNTED, amis: 250, meme_adresse: 0, dixieme: false, trentieme: true };
    t.db.answer("compter_amis", () => many);
    await t.post("etat", { info: INFO });
    const totals = { friendCounted: GESTURE_MAX, friendThirtieth: 1 };
    expect(await t.gestures()).toContainEqual(noted(totals, 7));
  });

  it("la naissance d'un invité de plus que la limite mesure ce qu'elle a compté", async () => {
    const t = setup();
    const seat = { place: 0, naissance: null, hote: null, compte: COUNTED };
    t.db.answer("accueillir_joueur", () => seat);
    expect((await t.post("etat", { info: INFO })).status).toBe(200);
    await t.settle();
    const totals = { friendCounted: 2, friendSameAddress: 1, friendTenth: 1 };
    expect(t.db.argsOf("noter_gestes")).toEqual([noted(totals, 7)]);
  });

  it("après la fermeture de la saison, la prise est refusée et rien n'est pris", async () => {
    const t = served(3);
    t.time.now = START + 40 * DAY_MS;
    expect(await t.take(1)).toEqual({ status: "closed" });
    expect(t.code.taken).toBe(0);
  });
});
