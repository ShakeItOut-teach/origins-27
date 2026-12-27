import { DAY_MS, createPlayer, serializeState } from "@o27/core";
import {
  FRIENDS,
  GESTURE_KEEP_DAYS,
  GESTURE_MAX,
  SEASON_CLOSING,
  elementTier,
  RATE_LIMITS,
} from "@o27/data";
import { describe, expect, it } from "vitest";
import { INFO, JSON_HEADERS, NOW, START, setup } from "./router-setup";

const PLAYER = "10000000-0000-4000-8000-000000000001";
const FRIENDS_TIER = elementTier("friends");
const MAP_TIER = elementTier("worldMap");
const SECRET = "courriel@exemple.test";
const PORTRAIT = { figure: "heros-limule", water: "night", outline: "cilia" };
const ASKER = {
  nom: "Vorticella",
  portrait: { ...PORTRAIT, heros: SECRET },
  teinte: 210,
  place: 7,
  zone: 2,
  joueur: SECRET,
  de: SECRET,
  cree_le: SECRET,
  close_le: SECRET,
};
const PAGE = { code: "ABC234", comptes: 0, payes: 0, coffres: 0, amis: [], nouvelles: [] };
const FILLED = { ...PAGE, comptes: 2, payes: 1, coffres: 3, amis: [{ ...ASKER, numero: 4 }] };

function player(tier = FRIENDS_TIER) {
  const t = setup();
  const state = { ...createPlayer(7, START, NOW, { worldSeed: 27, slot: 0 }), tier };
  t.states.set(PLAYER, { etat: JSON.parse(serializeState(state)) as unknown, version: 1 });
  return t;
}

function deciding(name: "demander_ami" | "repondre_ami", reponse: unknown, neuve: unknown = false) {
  const t = player();
  t.db.answer(name, () => ({ reponse, neuve, joueur: SECRET, amis: SECRET, close_le: SECRET }));
  return t;
}

function reading(found: unknown, tier = FRIENDS_TIER, page: object = PAGE) {
  const t = player(tier);
  t.db.answer("lire_amis", () => page);
  t.db.answer("lire_demandes_ami", () => found);
  return t;
}

const done = (body: object) => ({
  status: 200,
  headers: JSON_HEADERS,
  body: { status: "done", ...body },
});
const WITHOUT_REQUESTS = done({
  code: "ABC234",
  counted: 2,
  paid: 1,
  chests: 3,
  friends: [{ id: 4, name: "Vorticella", portrait: PORTRAIT, hue: 210, slot: 7 }],
  news: [],
  requests: null,
  sent: null,
});
const FAILED = { status: 500, headers: JSON_HEADERS, body: { error: "server" } };

const noted = (gesture: string) => ({
  p_jour: new Date(NOW).toISOString().slice(0, 10),
  p_palier: FRIENDS_TIER,
  p_gestes: { [gesture]: 1 },
  p_plafond: GESTURE_MAX,
  p_garder_jours: GESTURE_KEEP_DAYS,
});

describe("/amis { demander }", () => {
  it("demande à la place visée, pour ce joueur et cette saison, avec les bornes de data", async () => {
    const t = deciding("demander_ami", "envoyee", true);
    expect(await t.post("amis", { demander: 7 })).toEqual(done({ asked: "sent" }));
    expect(t.db.argsOf("demander_ami")).toEqual([
      {
        p_saison: 1,
        p_joueur: PLAYER,
        p_place: 7,
        p_palier: FRIENDS_TIER,
        p_amis: FRIENDS.maxFriends,
        p_demandes: FRIENDS.asksPerWindow,
        p_jours: FRIENDS.askDays,
      },
    ]);
    expect(t.names()).not.toContain("enregistrer");
  });

  it.each([
    ["envoyee", "sent"],
    ["ami", "friend"],
    ["plein", "full"],
    ["autre_plein", "theyAreFull"],
    ["jeune", "tooYoung"],
    ["limite", "limit"],
    ["personne", "nobody"],
  ])("%s devient %s, sans un mot de plus", async (reponse, asked) => {
    const reply = await deciding("demander_ami", reponse).post("amis", { demander: 7 });
    expect(reply).toEqual(done({ asked }));
  });

  it.each([
    ["envoyee", true, ["friendAskSent"]],
    ["ami", true, ["friendAskAccepted"]],
    ["envoyee", false, []],
    ["ami", false, []],
    ["limite", false, []],
    ["personne", false, []],
  ])("mesurée quand elle change quelque chose, jamais rejouée : %s, %s", async (r, n, gestures) => {
    const t = deciding("demander_ami", r, n);
    await t.post("amis", { demander: 7 });
    await t.settle();
    expect(t.db.argsOf("noter_gestes")).toEqual(gestures.map(noted));
  });
});

describe("/amis { repondre, accepte }", () => {
  it.each([true, false])("passe la réponse de qui est visé (%s)", async (accepte) => {
    const t = deciding("repondre_ami", accepte ? "ami" : "refusee", true);
    expect(await t.post("amis", { repondre: 7, accepte })).toEqual(
      done({ answered: accepte ? "friend" : "refused" }),
    );
    expect(t.db.argsOf("repondre_ami")).toEqual([
      {
        p_saison: 1,
        p_joueur: PLAYER,
        p_place: 7,
        p_accepte: accepte,
        p_amis: FRIENDS.maxFriends,
        p_jours: FRIENDS.askDays,
      },
    ]);
  });

  it.each([
    ["ami", "friend"],
    ["refusee", "refused"],
    ["plein", "full"],
    ["autre_plein", "theyAreFull"],
    ["aucune", "none"],
  ])("%s devient %s, sans un mot de plus", async (reponse, answered) => {
    const t = deciding("repondre_ami", reponse);
    expect(await t.post("amis", { repondre: 7, accepte: true })).toEqual(done({ answered }));
  });

  it.each([
    ["ami", true, ["friendAskAccepted"]],
    ["refusee", true, ["friendAskRefused"]],
    ["ami", false, []],
    ["refusee", false, []],
    ["autre_plein", false, []],
  ])("mesurée une fois : %s, %s", async (r, n, gestures) => {
    const t = deciding("repondre_ami", r, n);
    await t.post("amis", { repondre: 7, accepte: true });
    await t.settle();
    expect(t.db.argsOf("noter_gestes")).toEqual(gestures.map(noted));
  });
});

describe("/amis : demander et répondre, ce qui est refusé", () => {
  it.each([
    [{ demander: 7 }, { asked: "locked" }],
    [{ repondre: 7, accepte: true }, { answered: "locked" }],
  ])("avant le palier des amis, rien n'atteint la base : %j", async (body, reply) => {
    for (const t of [player(FRIENDS_TIER - 1), setup()]) {
      expect(await t.post("amis", body)).toEqual(done(reply));
      expect(t.names()).not.toContain("demander_ami");
      expect(t.names()).not.toContain("repondre_ami");
      await t.settle();
      expect(t.names()).not.toContain("noter_gestes");
    }
  });

  it.each([
    ["demander_ami", { demander: 7 }],
    ["repondre_ami", { repondre: 7, accepte: true }],
  ] as const)("%s en panne ou illisible : 500 et le journal", async (name, body) => {
    const down = player();
    down.db.fail(name, { message: "panne" });
    expect(await down.post("amis", body)).toEqual(FAILED);
    expect(down.logs).toEqual([{ message: "panne" }]);
    for (const found of [
      null,
      "ami",
      {},
      { reponse: "inconnue", neuve: true },
      { reponse: "ami" },
    ]) {
      const t = player();
      t.db.answer(name, () => found);
      expect(await t.post("amis", body)).toEqual(FAILED);
      expect(t.logs).toHaveLength(1);
    }
  });

  it("au-delà du débit de /amis : refusé avant la base", async () => {
    const t = deciding("demander_ami", "envoyee");
    const { max } = RATE_LIMITS.amis;
    for (let sent = 0; sent < max; sent += 1) await t.post("amis", { demander: 7 });
    expect((await t.post("amis", { demander: 7 })).status).toBe(429);
    expect(t.db.argsOf("demander_ami")).toHaveLength(max);
  });
});

describe("/amis {} : les demandes", () => {
  it("les reçues montrent la fiche de qui demande ; les envoyées, une place et rien d'autre", async () => {
    const t = reading({ recues: [ASKER], envoyees: [3, 12], close_le: SECRET });
    const { body } = await t.post("amis", {});
    expect(body).toMatchObject({
      requests: [{ slot: 7, name: "Vorticella", portrait: PORTRAIT, hue: 210 }],
      sent: [3, 12],
    });
    expect(JSON.stringify(body)).not.toMatch(/courriel|zone|close|"id"/);
    expect(t.db.argsOf("lire_demandes_ami")).toEqual([
      { p_saison: 1, p_joueur: PLAYER, p_jours: FRIENDS.askDays, p_limite: FRIENDS.asksShown },
    ]);
  });

  it("la zone de qui demande attend la carte", async () => {
    const { body } = await reading({ recues: [ASKER], envoyees: [] }, MAP_TIER).post("amis", {});
    expect(body).toMatchObject({ requests: [{ slot: 7, zone: 2 }] });
  });

  it.each([
    [null],
    [{ recues: null, envoyees: [] }],
    [{ recues: [], envoyees: {} }],
    [{ recues: ["ami"], envoyees: [] }],
    [{ recues: [{ ...ASKER, place: null }], envoyees: [] }],
    [{ recues: [], envoyees: ["3"] }],
  ])("illisibles %j : le reste de la page répond, le journal le dit", async (found) => {
    const t = reading(found, FRIENDS_TIER, FILLED);
    expect(await t.post("amis", {})).toEqual(WITHOUT_REQUESTS);
    expect(t.logs).toHaveLength(1);
  });

  it("en panne : le reste de la page répond, le journal le dit", async () => {
    const t = reading(null, FRIENDS_TIER, FILLED);
    t.db.fail("lire_demandes_ami", { message: "panne" });
    expect(await t.post("amis", {})).toEqual(WITHOUT_REQUESTS);
    expect(t.logs).toEqual([{ message: "panne" }]);
  });

  it("une demande acceptée se lit dans les nouvelles", async () => {
    const t = reading({ recues: [], envoyees: [] });
    const nouvelles = [{ ...ASKER, numero: 5, sorte: "ami", vue: false }];
    t.db.answer("lire_amis", () => ({ ...PAGE, nouvelles }));
    expect((await t.post("amis", {})).body).toMatchObject({
      news: [{ id: 5, kind: "befriended", name: "Vorticella", slot: 7, seen: false }],
    });
  });
});

describe("/etat : le nombre de demandes reçues", () => {
  it("dit combien attendent une réponse, et rien quand il n'y en a pas", async () => {
    const t = player();
    expect((await t.post("etat", { info: INFO })).body).not.toHaveProperty("friendRequests");
    t.db.answer("demandes_ami_recues", () => 2);
    expect((await t.post("etat", { info: INFO })).body).toHaveProperty("friendRequests", 2);
    expect(t.db.argsOf("demandes_ami_recues")[0]).toEqual({
      p_saison: 1,
      p_joueur: PLAYER,
      p_jours: FRIENDS.askDays,
      p_limite: FRIENDS.asksShown,
    });
  });

  it("avant le palier des amis, rien n'est demandé", async () => {
    const t = player(FRIENDS_TIER - 1);
    expect((await t.post("etat", { info: INFO })).body).not.toHaveProperty("friendRequests");
    expect(t.names()).not.toContain("demandes_ami_recues");
  });

  it("en panne ou illisible : la visite répond, le journal le dit", async () => {
    const t = player();
    t.db.fail("demandes_ami_recues", { message: "panne" });
    const down = await t.post("etat", { info: INFO });
    expect([down.status, (down.body as { friendRequests: unknown }).friendRequests]).toEqual([
      200,
      null,
    ]);
    t.db.answer("demandes_ami_recues", () => "2");
    expect((await t.post("etat", { info: INFO })).body).toHaveProperty("friendRequests", null);
    expect(t.logs).toHaveLength(2);
  });
});

describe("la purge des demandes", () => {
  it("celles de plus de sept jours partent par lots, même si la purge d'avant échoue", async () => {
    const t = setup();
    t.db.fail("purger_nouvelles_ami", { message: "nouvelles" });
    await t.post("etat", { info: INFO });
    await t.settle();
    expect(t.db.argsOf("purger_demandes_ami")).toEqual([
      {
        p_avant: new Date(NOW - FRIENDS.askDays * DAY_MS).toISOString(),
        p_limite: SEASON_CLOSING.purgeBatch,
      },
    ]);
    const names = t.names();
    expect(names.indexOf("purger_demandes_ami")).toBeLessThan(names.indexOf("purger_visiteurs"));
  });

  it("en panne : la visite répond, le journal le dit, la purge suivante passe", async () => {
    const t = setup();
    t.db.fail("purger_demandes_ami", { message: "demandes" });
    expect((await t.post("etat", { info: INFO })).status).toBe(200);
    await t.settle();
    expect(t.logs).toEqual([{ message: "demandes" }]);
    expect(t.names()).toContain("purger_visiteurs");
  });
});
