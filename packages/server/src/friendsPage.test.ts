import {
  DAY_MS,
  applyOrder,
  createPlayer,
  firstSortie,
  serializeState,
  visiblePlaces,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import {
  FRIENDS,
  FriendCodeSchema,
  GESTURE_KEEP_DAYS,
  GESTURE_MAX,
  PLAIN_PORTRAIT,
  SEASON_CLOSING,
  elementTier,
} from "@o27/data";
import { describe, expect, it } from "vitest";
import { handleFriends } from "./friendsPage";
import { INFO, JSON_HEADERS, NOW, START, setup } from "./router-setup";

const PORTRAIT = { figure: "heros-limule", water: "night", outline: "cilia" };
const FRIENDS_TIER = elementTier("friends");
const MAP_TIER = elementTier("worldMap");
const SECRET = "courriel@exemple.test";

const LEAKS = {
  joueur: SECRET,
  autre: SECRET,
  email: SECRET,
  cree_le: SECRET,
  vue_le: SECRET,
  banner: SECRET,
  seenAt: SECRET,
};
const NEIGHBOUR = {
  ...LEAKS,
  numero: 4,
  nom: "Vorticella",
  portrait: { ...PORTRAIT, heros: SECRET },
  teinte: 210,
  place: 0,
  zone: 2,
};
const FARAWAY = { ...NEIGHBOUR, numero: 9, nom: "Lointaine", place: null, zone: null };

const codesSent = (sent: unknown): string[] =>
  (Array.isArray(sent) ? sent : []).map((code) => FriendCodeSchema.parse(code));

const page = (changes: object = {}) => ({
  code: "ABC234",
  comptes: 0,
  payes: 0,
  coffres: 0,
  amis: [],
  nouvelles: [],
  ...changes,
});

function saved(tier: number, at = NOW): PlayerState {
  return { ...createPlayer(7, START, at, { worldSeed: 27, slot: 0 }), tier };
}

function started(state: PlayerState = saved(MAP_TIER)) {
  const t = setup();
  t.states.set("10000000-0000-4000-8000-000000000001", {
    etat: JSON.parse(serializeState(state)) as unknown,
    version: 1,
  });
  return t;
}

function opened(found: unknown = page(), state?: PlayerState) {
  const t = started(state);
  t.db.answer("lire_amis", () => found);
  return t;
}

const HOST = { name: "Vorticella", portrait: PORTRAIT, hue: 210 };
const UNPLACED = { ...HOST, slot: null };

function visiting(state: PlayerState, where: unknown) {
  const t = started(state);
  t.db.answer("regarder_code_ami", () => NEIGHBOUR);
  t.db.answer("situer_hote_ami", () => where);
  return t;
}

function exploring() {
  const start = saved(FRIENDS_TIER - 1);
  const ready = { ...start, counters: { ...start.counters, mapHarvests: 0 } };
  const [place] = visiblePlaces(27, 0);
  if (place === undefined) throw new Error("lieu attendu");
  const sent = applyOrder(ready, { type: "sendExpedition", place: place.id }, NOW);
  if (!sent.ok) throw new Error("expédition attendue");
  const trip = firstSortie(sent.state, "expedition");
  if (trip === null) throw new Error("expédition en route attendue");
  return { state: sent.state, back: trip.returnsAt };
}

const noted = (gesture: string, tier: number) => ({
  p_jour: new Date(NOW).toISOString().slice(0, 10),
  p_palier: tier,
  p_gestes: { [gesture]: 1 },
  p_plafond: GESTURE_MAX,
  p_garder_jours: GESTURE_KEEP_DAYS,
});

const done = (body: object) => ({
  status: 200,
  headers: JSON_HEADERS,
  body: { status: "done", ...body },
});
const NO_REQUESTS = { requests: [], sent: [] };
const FAILED = { status: 500, headers: JSON_HEADERS, body: { error: "server" } };

describe("/amis {} : la page d'un joueur", () => {
  it("demande sa page pour ce joueur et cette saison, avec les bornes de data", async () => {
    const t = opened();
    expect(await t.post("amis", {})).toEqual(
      done({
        code: "ABC234",
        counted: 0,
        paid: 0,
        chests: 0,
        friends: [],
        news: [],
        ...NO_REQUESTS,
      }),
    );
    expect(t.db.argsOf("lire_amis")).toEqual([
      {
        p_saison: 1,
        p_joueur: "10000000-0000-4000-8000-000000000001",
        p_amis: FRIENDS.maxFriends,
        p_nouvelles: FRIENDS.newsShown,
      },
    ]);
    expect(t.names()).not.toContain("donner_code_ami");
  });

  it("d'un ami du même océan : nom, portrait, place et zone, rien d'autre", async () => {
    const reply = await opened(page({ amis: [NEIGHBOUR] })).post("amis", {});
    expect(reply.body).toEqual({
      status: "done",
      code: "ABC234",
      counted: 0,
      paid: 0,
      chests: 0,
      friends: [{ id: 4, name: "Vorticella", portrait: PORTRAIT, hue: 210, slot: 0, zone: 2 }],
      news: [],
      ...NO_REQUESTS,
    });
    expect(JSON.stringify(reply.body)).not.toContain(SECRET);
  });

  it("dit qui a compté cette saison, et qui l'a invité ; rien quand la base ne le dit pas", async () => {
    const amis = [
      { ...NEIGHBOUR, compte: true, compte_saison: false, hote: false },
      { ...NEIGHBOUR, numero: 5, compte: null, compte_saison: null, hote: true },
      { ...NEIGHBOUR, numero: 6, compte: true, compte_saison: true },
    ];
    const { body } = await opened(page({ amis })).post("amis", {});
    const { friends } = body as { friends: Record<string, unknown>[] };
    expect(friends.map(({ counted, thisSeason, host }) => ({ counted, thisSeason, host }))).toEqual(
      [{ counted: true, thisSeason: false }, { host: true }, { counted: true, thisSeason: true }],
    );
    expect(friends[0]).not.toHaveProperty("host");
  });

  it("d'un ami d'un autre océan : son nom et son portrait, jamais sa place", async () => {
    const reply = await opened(page({ amis: [FARAWAY, { ...FARAWAY, zone: 1 }] })).post("amis", {});
    const friend = { id: 9, name: "Lointaine", portrait: PORTRAIT, hue: 210 };
    expect(reply.body).toMatchObject({ friends: [friend, friend] });
    expect(JSON.stringify(reply.body)).not.toMatch(/slot|zone/);
  });

  it("la zone d'un ami attend que la carte soit ouverte à qui regarde", async () => {
    const reply = await opened(page({ amis: [NEIGHBOUR] }), saved(FRIENDS_TIER)).post("amis", {});
    expect(reply.body).toHaveProperty("friends", [
      { id: 4, name: "Vorticella", portrait: PORTRAIT, hue: 210, slot: 0 },
    ]);
  });

  it("la zone d'un ami s'ouvre au jour de la carte", async () => {
    const midnight = START + 2 * DAY_MS;
    const t = opened(page({ amis: [NEIGHBOUR] }), saved(MAP_TIER - 1, midnight - 3_600_000));
    t.time.now = midnight - 1;
    expect(JSON.stringify((await t.post("amis", {})).body)).not.toContain("zone");
    t.time.now = midnight;
    expect((await t.post("amis", {})).body).toMatchObject({ friends: [{ id: 4, zone: 2 }] });
    expect(t.names()).not.toContain("enregistrer");
  });

  it("un ami pas revenu cette saison, au portrait inconnu : sans nom, la cellule", async () => {
    const absent = { numero: 5, nom: null, portrait: null, place: null, zone: null };
    const reply = await opened(page({ amis: [absent] })).post("amis", {});
    expect(reply.body).toHaveProperty("friends", [
      { id: 5, name: null, portrait: { ...PLAIN_PORTRAIT } },
    ]);
  });

  it.each([[null], [undefined], [-1], [360], [1.5], ["210"]])(
    "une teinte illisible (%j) n'est pas inventée : elle n'y est pas",
    async (teinte) => {
      const reply = await opened(page({ amis: [{ ...NEIGHBOUR, teinte }] })).post("amis", {});
      expect(reply.body).toMatchObject({ friends: [{ id: 4 }] });
      expect(JSON.stringify(reply.body)).not.toContain("hue");
    },
  );

  it("les nouvelles disent qui, sans l'heure ; une sorte d'une version suivante est passée", async () => {
    const news = [
      { ...NEIGHBOUR, numero: 31, sorte: "arrive", vue: false },
      { ...NEIGHBOUR, numero: 30, sorte: "sorte-future", vue: false },
      { ...NEIGHBOUR, numero: 20, sorte: "compte", vue: false },
      { ...FARAWAY, numero: 12, sorte: "fini", vue: true },
    ];
    const reply = await opened(page({ nouvelles: news })).post("amis", {});
    expect(reply.body).toHaveProperty("news", [
      { id: 31, kind: "arrived", name: "Vorticella", slot: 0, seen: false },
      { id: 20, kind: "counted", name: "Vorticella", slot: 0, seen: false },
      { id: 12, kind: "ended", name: "Lointaine", seen: true },
    ]);
    expect(JSON.stringify(reply.body)).not.toContain(SECRET);
  });

  it("un compte sans partie : une page vide, sans code, et aucune partie créée", async () => {
    const t = setup();
    expect(await t.post("amis", {})).toEqual(
      done({ code: null, counted: 0, paid: 0, chests: 0, friends: [], news: [], ...NO_REQUESTS }),
    );
    for (const name of [
      "lire_amis",
      "donner_code_ami",
      "accueillir_joueur",
      "compter_amis",
      "enregistrer",
    ]) {
      expect(t.names()).not.toContain(name);
    }
  });

  it.each([
    [42],
    ["page"],
    [page({ amis: null })],
    [page({ comptes: null })],
    [page({ payes: null })],
    [page({ coffres: -1 })],
    [page({ nouvelles: {} })],
    [page({ amis: ["ami"] })],
    [page({ amis: [{ ...NEIGHBOUR, numero: null }] })],
    [page({ nouvelles: ["nouvelle"] })],
    [page({ nouvelles: [{ ...NEIGHBOUR, numero: null, sorte: "arrive", vue: false }] })],
  ])("une page illisible %j : 500 et le journal", async (found) => {
    const t = opened(found);
    expect(await t.post("amis", {})).toEqual(FAILED);
    expect(t.logs).toHaveLength(1);
  });
});

describe("/amis : le palier, à l'heure du serveur", () => {
  it("une expédition rentrée depuis l'enregistrement ouvre la page des amis", async () => {
    const { state, back } = exploring();
    const t = opened(page({ code: null, amis: [NEIGHBOUR] }), state);
    t.db.answer("donner_code_ami", () => "ABC234");
    t.db.answer("finir_ami", () => true);
    t.db.answer("voir_nouvelles_ami", () => null);
    t.db.answer("voir_avertissement_ami", () => true);

    t.time.now = back - 1;
    expect(await t.post("amis", {})).toEqual(
      done({ code: null, counted: 0, paid: 0, chests: 0, friends: [], news: [], ...NO_REQUESTS }),
    );
    expect(await t.post("amis", { finir: 4 })).toEqual(done({}));
    expect(await t.post("amis", { vues: 31 })).toEqual(done({}));
    expect(await t.post("amis", { compris: 4 })).toEqual(done({}));
    for (const name of [
      "donner_code_ami",
      "finir_ami",
      "voir_nouvelles_ami",
      "voir_avertissement_ami",
    ]) {
      expect(t.names()).not.toContain(name);
    }

    t.time.now = back;
    const reply = await t.post("amis", {});
    expect(reply.body).toMatchObject({ code: "ABC234", friends: [{ id: 4 }] });
    await t.post("amis", { finir: 4 });
    await t.post("amis", { vues: 31 });
    await t.post("amis", { compris: 4 });
    expect(t.db.argsOf("voir_avertissement_ami")).toHaveLength(1);
    expect(t.db.argsOf("finir_ami")).toHaveLength(1);
    expect(t.db.argsOf("voir_nouvelles_ami")).toHaveLength(1);
    expect(t.names()).not.toContain("enregistrer");
  });

  it("une partie enregistrée plus tard que l'heure du serveur garde son palier", async () => {
    const t = opened(page(), saved(FRIENDS_TIER));
    t.time.now = NOW - 1000;
    expect((await t.post("amis", {})).body).toMatchObject({ code: "ABC234" });
  });

  it("une partie illisible : 500 et le journal", async () => {
    const t = opened();
    t.states.set("10000000-0000-4000-8000-000000000001", { etat: { version: 0 }, version: 1 });
    expect(await t.post("amis", {})).toEqual(FAILED);
    expect(t.logs).toHaveLength(1);
  });
});

describe("/amis {} : donner un code", () => {
  it("avant le palier des amis : une page vide, et aucun code donné", async () => {
    for (const tier of [0, FRIENDS_TIER - 1]) {
      const t = opened(page({ code: null, amis: [NEIGHBOUR] }), saved(tier));
      expect(await t.post("amis", {})).toEqual(
        done({ code: null, counted: 0, paid: 0, chests: 0, friends: [], news: [], ...NO_REQUESTS }),
      );
      expect(t.names()).not.toContain("donner_code_ami");
    }
    const t = opened(page({ code: null, amis: [NEIGHBOUR] }), saved(FRIENDS_TIER));
    let given: string | undefined;
    t.db.answer("donner_code_ami", ({ p_codes }) => (given = codesSent(p_codes)[0]));
    const reply = await t.post("amis", {});
    expect(reply.body).toMatchObject({ code: given, friends: [{ id: 4 }] });
    await t.settle();
    expect(t.db.argsOf("noter_gestes")).toEqual([noted("friendCodeGiven", FRIENDS_TIER)]);
  });

  it("un code donné par une demande simultanée n'est pas mesuré", async () => {
    const t = opened(page({ code: null }));
    t.db.answer("donner_code_ami", () => "ABC234");
    expect((await t.post("amis", {})).body).toMatchObject({ code: "ABC234" });
    await t.settle();
    expect(t.names()).not.toContain("noter_gestes");
  });

  it("un code déjà donné n'est pas mesuré une seconde fois", async () => {
    const t = opened();
    await t.post("amis", {});
    await t.settle();
    expect(t.names()).not.toContain("noter_gestes");
  });

  it("un joueur sans code en reçoit un, choisi par la base parmi plusieurs tirés", async () => {
    const t = opened(page({ code: null }));
    let seed = 0;
    const asked: string[] = [];
    t.db.answer("donner_code_ami", ({ p_codes }) => {
      asked.push(...codesSent(p_codes));
      return asked[1];
    });
    const deps = {
      db: t.db,
      log: (error: unknown) => t.logs.push(error),
      newSeed: () => (seed += 2 ** 29 + 7) % 2 ** 32,
      clock: () => NOW,
      waitUntil: () => undefined,
      repo: {
        load: () => Promise.resolve({ state: serializeState(saved(MAP_TIER)), version: 1 }),
      },
    };
    const reply = await handleFriends(deps, 1, "10000000-0000-4000-8000-000000000001", {});
    expect(JSON.parse(reply.body ?? "")).toMatchObject({ code: asked[1] });
    expect(new Set(asked).size).toBe(asked.length);
    expect(asked.length).toBeGreaterThan(1);
    expect(t.db.argsOf("donner_code_ami")).toMatchObject([
      { p_joueur: "10000000-0000-4000-8000-000000000001" },
    ]);
    expect(t.logs).toEqual([]);
  });

  it.each([[null], ["abc"], [42]])(
    "la base ne donne aucun code lisible (%j) : 500 et le journal",
    async (given) => {
      const t = opened(page({ code: null }));
      t.db.answer("donner_code_ami", () => given);
      expect(await t.post("amis", {})).toEqual(FAILED);
      expect(t.logs).toHaveLength(1);
    },
  );
});

describe("/amis { regarder } : qui invite", () => {
  it("à qui n'a pas de partie : son nom et son portrait, jamais sa place ni son océan", async () => {
    const t = setup();
    t.db.answer("regarder_code_ami", () => ({ ...NEIGHBOUR, monde: 3 }));
    const reply = await t.post("amis", { regarder: "ABC234" });
    expect(reply).toEqual(done({ host: HOST }));
    expect(t.db.argsOf("regarder_code_ami")).toEqual([{ p_saison: 1, p_code: "ABC234" }]);
    expect(t.names()).not.toContain("situer_hote_ami");
  });

  it.each([
    [{ place: 7 }, { slot: 7 }],
    [{ place: 509 }, { slot: 509 }],
    [{ autre_ocean: true }, { otherOcean: true }],
    [null, {}],
  ])("pour qui joue déjà, dès le palier des amis : %j devient %j", async (found, where) => {
    const t = visiting(saved(FRIENDS_TIER), found);
    expect(await t.post("amis", { regarder: "ABC234" })).toEqual(
      done({ host: { ...HOST, ...where } }),
    );
    expect(t.db.argsOf("situer_hote_ami")).toEqual([
      { p_saison: 1, p_joueur: "10000000-0000-4000-8000-000000000001", p_code: "ABC234" },
    ]);
  });

  it("une liste fermée : ni l'océan, ni la zone, même la carte ouverte", async () => {
    const t = visiting(saved(MAP_TIER), {
      ...LEAKS,
      place: 7,
      monde: 3,
      zone: 2,
      autre_ocean: true,
    });
    const { body } = await t.post("amis", { regarder: "ABC234" });
    expect(body).toEqual({ status: "done", host: { ...HOST, slot: 7 } });
  });

  it("avant le palier des amis, sa place n'est pas demandée à la base", async () => {
    const t = visiting(saved(FRIENDS_TIER - 1), { place: 7 });
    expect(await t.post("amis", { regarder: "ABC234" })).toEqual(done({ host: HOST }));
    expect(t.names()).not.toContain("situer_hote_ami");
  });

  it("un code que personne n'a reste personne, même pour qui joue", async () => {
    const t = visiting(saved(FRIENDS_TIER), null);
    t.db.answer("regarder_code_ami", () => null);
    expect(await t.post("amis", { regarder: "ZZZZZZ" })).toEqual(done({ host: null }));
  });

  it.each([["ici"], [{}], [{ place: -1 }], [{ place: "7" }], [{ autre_ocean: 1 }]])(
    "sa place illisible %j : son visage reste, sa place inconnue, le journal le dit",
    async (found) => {
      const t = visiting(saved(FRIENDS_TIER), found);
      expect(await t.post("amis", { regarder: "ABC234" })).toEqual(done({ host: UNPLACED }));
      expect(t.logs).toHaveLength(1);
    },
  );

  it("sa place en panne, ou la partie de qui regarde illisible : sa place inconnue", async () => {
    const down = visiting(saved(FRIENDS_TIER), null);
    down.db.fail("situer_hote_ami", { message: "panne" });
    expect(await down.post("amis", { regarder: "ABC234" })).toEqual(done({ host: UNPLACED }));
    expect(down.logs).toEqual([{ message: "panne" }]);

    const torn = visiting(saved(FRIENDS_TIER), { place: 7 });
    torn.states.set("10000000-0000-4000-8000-000000000001", {
      etat: { version: 9999 },
      version: 1,
    });
    expect(await torn.post("amis", { regarder: "ABC234" })).toEqual(done({ host: UNPLACED }));
    expect(torn.logs).toHaveLength(1);
  });

  it("un code que personne n'a : null", async () => {
    const t = setup();
    t.db.answer("regarder_code_ami", () => null);
    expect(await t.post("amis", { regarder: "ZZZZZZ" })).toEqual(done({ host: null }));
  });

  it("une réponse illisible : 500 et le journal", async () => {
    const t = setup();
    t.db.answer("regarder_code_ami", () => "qui");
    expect(await t.post("amis", { regarder: "ABC234" })).toEqual(FAILED);
    expect(t.logs).toHaveLength(1);
  });
});

describe("/amis { finir } et { vues }", () => {
  it.each([true, false])(
    "finie, déjà finie, inconnue ou celle d'un autre (%j) : la même réponse",
    async (ended) => {
      const t = started(saved(FRIENDS_TIER));
      t.db.answer("finir_ami", () => ended);
      expect(await t.post("amis", { finir: 4 })).toEqual(done({}));
      expect(t.db.argsOf("finir_ami")).toEqual([
        { p_joueur: "10000000-0000-4000-8000-000000000001", p_numero: 4 },
      ]);
      await t.settle();
      const measured = ended ? [noted("friendEnded", FRIENDS_TIER)] : [];
      expect(t.db.argsOf("noter_gestes")).toEqual(measured);
    },
  );

  it("les nouvelles vues sont celles de ce joueur, jusqu'à la dernière montrée", async () => {
    const t = started();
    t.db.answer("voir_nouvelles_ami", () => null);
    expect(await t.post("amis", { vues: 31 })).toEqual(done({}));
    expect(t.db.argsOf("voir_nouvelles_ami")).toEqual([
      {
        p_joueur: "10000000-0000-4000-8000-000000000001",
        p_derniere: 31,
        p_sortes: ["arrive", "compte", "fini", "ami"],
      },
    ]);
  });
});

describe("/amis : ce qui est refusé", () => {
  it.each([
    [null],
    ["{}"],
    [[]],
    [{ regarder: "abc234" }],
    [{ regarder: "ABC234\n" }],
    [{ finir: 0 }],
    [{ finir: 1.5 }],
    [{ finir: "4" }],
    [{ finir: 2 ** 53 }],
    [{ vues: true }],
    [{ vues: 0 }],
    [{ vues: 1.5 }],
    [{ finir: 4, vues: 31 }],
    [{ finir: 4, joueur: "20000000-0000-4000-8000-000000000001" }],
    [{ demander: 510 }],
    [{ repondre: 3 }],
    [{ demander: 3, finir: 4 }],
    [{ compris: 0 }],
    [{ compris: "4" }],
    [{ compris: 4, finir: 4 }],
  ])("%j : 400, sans toucher à la base", async (body) => {
    const t = setup();
    const reply = await t.post("amis", body);
    expect(reply).toEqual({ status: 400, headers: JSON_HEADERS, body: { status: "invalid" } });
    expect(t.names()).toEqual(["prendre_jeton", "getUser", "saisons"]);
  });

  it.each([
    ["lire_amis", {}],
    ["regarder_code_ami", { regarder: "ABC234" }],
    ["finir_ami", { finir: 4 }],
    ["voir_nouvelles_ami", { vues: 31 }],
    ["voir_avertissement_ami", { compris: 4 }],
  ])("%s en panne : 500 et le journal", async (name, body) => {
    const t = started();
    t.db.fail(name, { message: "panne" });
    expect(await t.post("amis", body)).toEqual(FAILED);
    expect(t.logs).toEqual([{ message: "panne" }]);
  });

  it("sans saison commencée : fermé ; sans compte : refusé", async () => {
    const t = opened();
    expect((await t.post("amis", {}, "INCONNU")).status).toBe(401);
    t.noSeason();
    expect((await t.post("amis", {})).status).toBe(403);
    expect(t.names()).not.toContain("lire_amis");
  });
});

describe("la purge des nouvelles", () => {
  it("après une visite, celles de plus de trente jours partent par lots, une fois par période", async () => {
    const t = setup();
    t.db.fail("purger_sanctions", { message: "sanctions" });
    await t.post("etat", { info: INFO });
    await t.post("etat", { info: INFO });
    await t.settle();
    expect(t.db.argsOf("purger_nouvelles_ami")).toEqual([
      {
        p_avant: new Date(NOW - 30 * DAY_MS).toISOString(),
        p_limite: SEASON_CLOSING.purgeBatch,
      },
    ]);
  });

  it("en panne : la visite répond, le journal le dit", async () => {
    const t = setup();
    t.db.fail("purger_nouvelles_ami", { message: "nouvelles" });
    expect((await t.post("etat", { info: INFO })).status).toBe(200);
    await t.settle();
    expect(t.logs).toEqual([{ message: "nouvelles" }]);
  });
});
