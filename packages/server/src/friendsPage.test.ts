import { DAY_MS } from "@o27/core";
import { FRIENDS, FriendCodeSchema, PLAIN_PORTRAIT, SEASON_CLOSING, elementTier } from "@o27/data";
import { describe, expect, it } from "vitest";
import { handleFriends } from "./friendsPage";
import { INFO, JSON_HEADERS, NOW, setup } from "./router-setup";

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
  place: 0,
  zone: 2,
};
const FARAWAY = { ...NEIGHBOUR, numero: 9, nom: "Lointaine", place: null, zone: null };

const page = (changes: object = {}) => ({
  palier: MAP_TIER,
  code: "ABC234",
  amis: [],
  nouvelles: [],
  ...changes,
});

function opened(found: unknown = page()) {
  const t = setup();
  t.db.answer("lire_amis", () => found);
  return t;
}

const done = (body: object) => ({
  status: 200,
  headers: JSON_HEADERS,
  body: { status: "done", ...body },
});
const FAILED = { status: 500, headers: JSON_HEADERS, body: { error: "server" } };

describe("/amis {} : la page d'un joueur", () => {
  it("demande sa page pour ce joueur et cette saison, avec les bornes de data", async () => {
    const t = opened();
    expect(await t.post("amis", {})).toEqual(done({ code: "ABC234", friends: [], news: [] }));
    expect(t.db.argsOf("lire_amis")).toEqual([
      {
        p_saison: 1,
        p_joueur: "joueur-1",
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
      friends: [{ id: 4, name: "Vorticella", portrait: PORTRAIT, slot: 0, zone: 2 }],
      news: [],
    });
    expect(JSON.stringify(reply.body)).not.toContain(SECRET);
  });

  it("d'un ami d'un autre océan : son nom et son portrait, jamais sa place", async () => {
    const reply = await opened(page({ amis: [FARAWAY, { ...FARAWAY, zone: 1 }] })).post("amis", {});
    const friend = { id: 9, name: "Lointaine", portrait: PORTRAIT };
    expect(reply.body).toMatchObject({ friends: [friend, friend] });
    expect(JSON.stringify(reply.body)).not.toMatch(/slot|zone/);
  });

  it("la zone d'un ami attend que la carte soit ouverte à qui regarde", async () => {
    const reply = await opened(page({ palier: MAP_TIER - 1, amis: [NEIGHBOUR] })).post("amis", {});
    expect(reply.body).toHaveProperty("friends", [
      { id: 4, name: "Vorticella", portrait: PORTRAIT, slot: 0 },
    ]);
  });

  it("un ami pas revenu cette saison, au portrait inconnu : sans nom, la cellule", async () => {
    const absent = { numero: 5, nom: null, portrait: null, place: null, zone: null };
    const reply = await opened(page({ amis: [absent] })).post("amis", {});
    expect(reply.body).toHaveProperty("friends", [
      { id: 5, name: null, portrait: { ...PLAIN_PORTRAIT } },
    ]);
  });

  it("les nouvelles disent qui, sans l'heure ; une sorte d'une version suivante est passée", async () => {
    const news = [
      { ...NEIGHBOUR, numero: 31, sorte: "arrive", vue: false },
      { ...NEIGHBOUR, numero: 30, sorte: "sorte-future", vue: false },
      { ...FARAWAY, numero: 12, sorte: "fini", vue: true },
    ];
    const reply = await opened(page({ nouvelles: news })).post("amis", {});
    expect(reply.body).toHaveProperty("news", [
      { id: 31, kind: "arrived", name: "Vorticella", slot: 0, seen: false },
      { id: 12, kind: "ended", name: "Lointaine", seen: true },
    ]);
    expect(JSON.stringify(reply.body)).not.toContain(SECRET);
  });

  it("un compte sans partie : une page vide, sans code, et aucune partie créée", async () => {
    const t = opened(null);
    expect(await t.post("amis", {})).toEqual(done({ code: null, friends: [], news: [] }));
    for (const name of ["donner_code_ami", "prendre_place_ami", "enregistrer"]) {
      expect(t.names()).not.toContain(name);
    }
  });

  it.each([
    [42],
    ["page"],
    [page({ palier: null })],
    [page({ amis: null })],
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

describe("/amis {} : donner un code", () => {
  it("avant le palier des amis : une page vide, et aucun code donné", async () => {
    for (const palier of [0, FRIENDS_TIER - 1]) {
      const t = opened(page({ palier, code: null, amis: [NEIGHBOUR] }));
      expect(await t.post("amis", {})).toEqual(done({ code: null, friends: [], news: [] }));
      expect(t.names()).not.toContain("donner_code_ami");
    }
    const t = opened(page({ palier: FRIENDS_TIER, code: null, amis: [NEIGHBOUR] }));
    t.db.answer("donner_code_ami", () => "ABC234");
    const reply = await t.post("amis", {});
    expect(reply.body).toMatchObject({ code: "ABC234", friends: [{ id: 4 }] });
  });

  it("un joueur sans code en reçoit un, choisi par la base parmi plusieurs tirés", async () => {
    const t = opened(page({ code: null }));
    let seed = 0;
    const asked: string[] = [];
    t.db.answer("donner_code_ami", ({ p_codes }) => {
      asked.push(...FriendCodeSchema.array().parse(p_codes));
      return asked[1];
    });
    const deps = {
      db: t.db,
      log: (error: unknown) => t.logs.push(error),
      newSeed: () => (seed += 2 ** 29 + 7) % 2 ** 32,
    };
    const reply = await handleFriends(deps, 1, "joueur-1", {});
    expect(JSON.parse(reply.body ?? "")).toMatchObject({ code: asked[1] });
    expect(new Set(asked).size).toBe(asked.length);
    expect(asked.length).toBeGreaterThan(1);
    expect(t.db.argsOf("donner_code_ami")).toMatchObject([{ p_joueur: "joueur-1" }]);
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
  it("son nom et son portrait, jamais sa place ni son océan", async () => {
    const t = setup();
    t.db.answer("regarder_code_ami", () => ({ ...NEIGHBOUR, monde: 3 }));
    const reply = await t.post("amis", { regarder: "ABC234" });
    expect(reply).toEqual(done({ host: { name: "Vorticella", portrait: PORTRAIT } }));
    expect(t.db.argsOf("regarder_code_ami")).toEqual([{ p_saison: 1, p_code: "ABC234" }]);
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
      const t = setup();
      t.db.answer("finir_ami", () => ended);
      expect(await t.post("amis", { finir: 4 })).toEqual(done({}));
      expect(t.db.argsOf("finir_ami")).toEqual([
        { p_joueur: "joueur-1", p_numero: 4, p_palier: FRIENDS_TIER },
      ]);
    },
  );

  it("les nouvelles vues sont celles de ce joueur, jusqu'à la dernière montrée", async () => {
    const t = setup();
    t.db.answer("voir_nouvelles_ami", () => null);
    expect(await t.post("amis", { vues: 31 })).toEqual(done({}));
    expect(t.db.argsOf("voir_nouvelles_ami")).toEqual([
      { p_joueur: "joueur-1", p_derniere: 31, p_palier: FRIENDS_TIER },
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
    [{ finir: 4, joueur: "joueur-2" }],
    [{ demander: 3 }],
    [{ compris: 3 }],
  ])("%j : 400, sans toucher à la base", async (body) => {
    const t = setup();
    const reply = await t.post("amis", body);
    expect(reply).toEqual({ status: 400, headers: JSON_HEADERS, body: { status: "invalid" } });
    expect(t.names()).toEqual(["getUser", "prendre_jeton", "saisons"]);
  });

  it.each([
    ["lire_amis", {}],
    ["regarder_code_ami", { regarder: "ABC234" }],
    ["finir_ami", { finir: 4 }],
    ["voir_nouvelles_ami", { vues: 31 }],
  ])("%s en panne : 500 et le journal", async (name, body) => {
    const t = setup();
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
