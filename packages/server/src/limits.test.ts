// Le contrôle de la règle B-08 : chaque chemin du serveur a sa limite de débit, écrite dans
// `data`, tenue par la base (`prendre_jeton`) et vérifiée avant tout autre travail. Le test
// parcourt la liste des chemins : un chemin ajouté sans limite n'y échappe pas.
import { DAY_MS } from "@o27/core";
import { RATE_LIMITS, SERVER_ROUTES } from "@o27/data";
import { describe, expect, it } from "vitest";
import { createFakeAuth, createFakeDb, segment, signedToken } from "./fake-db";
import { toB64url, utf8 } from "./push";
import { createGame } from "./router";

const START = Date.UTC(2027, 0, 1);
const NOW = START + 3 * DAY_MS;
const SEASON = { id: 1, debut: new Date(START).toISOString(), graine: 27 };
const JSON_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
const TOO_MANY = { status: 429, headers: JSON_HEADERS, body: { status: "tooMany" } };

const ACCOUNTS = {
  JETON: { id: "10000000-0000-4000-8000-000000000001", is_anonymous: true },
  AUTRE: { id: "20000000-0000-4000-8000-000000000001", is_anonymous: true },
};

function setup() {
  const db = createFakeDb();
  const time = { now: NOW };
  const logs: unknown[] = [];
  const reads = { body: 0 };
  db.seasons(() => [SEASON]);
  const auth = createFakeAuth(db.calls, ACCOUNTS);
  const game = createGame({
    db,
    auth,
    clock: () => time.now,
    newSeed: () => 1,
    log: (error) => logs.push(error),
    waitUntil: () => undefined,
  });
  const post = (route: string, body: unknown = {}, name = "JETON") =>
    send(route, body, `Bearer ${signedToken(ACCOUNTS, name)}`);
  async function send(route: string, body: unknown, authorization: string) {
    const reply = await game({
      method: "POST",
      path: `/functions/v1/jeu/${route}`,
      authorization,
      body: () => {
        reads.body += 1;
        return Promise.resolve(body);
      },
    });
    const parsed: unknown = reply.body === null ? null : JSON.parse(reply.body);
    return { status: reply.status, headers: reply.headers, body: parsed };
  }
  /** Use toute la fenêtre d'un chemin, comme l'auraient fait des demandes déjà passées. */
  async function exhaust(
    route: (typeof SERVER_ROUTES)[number],
    player = "10000000-0000-4000-8000-000000000001",
  ) {
    const { max, windowSeconds } = RATE_LIMITS[route];
    for (let i = 0; i < max; i += 1) {
      const { data } = await db.rpc("prendre_jeton", {
        p_joueur: player,
        p_chemin: route,
        p_max: max,
        p_fenetre_ms: windowSeconds * 1000,
        p_maintenant: time.now,
      });
      expect(data).toBe(true);
    }
    db.calls.length = 0;
  }
  const names = () => db.calls.map((call) => call.name);
  return { auth, db, time, logs, reads, post, send, exhaust, names };
}

describe("B-08 : chaque chemin du serveur a sa limite de débit", () => {
  it("la liste des chemins est celle des limites : aucun chemin n'en manque", () => {
    expect(Object.keys(RATE_LIMITS).sort()).toEqual([...SERVER_ROUTES].sort());
  });

  it.each(SERVER_ROUTES)(
    "/%s : un jeton est pris avant tout, avec la limite de data",
    async (route) => {
      const t = setup();
      t.db.answer("prendre_jeton", () => false);
      const reply = await t.post(route);
      expect(reply).toEqual(TOO_MANY);
      expect(t.names()).toEqual(["prendre_jeton"]);
      expect(t.db.argsOf("prendre_jeton")).toEqual([
        {
          p_joueur: "10000000-0000-4000-8000-000000000001",
          p_chemin: route,
          p_max: RATE_LIMITS[route].max,
          p_fenetre_ms: RATE_LIMITS[route].windowSeconds * 1000,
          p_maintenant: NOW,
        },
      ]);
      expect(t.reads.body).toBe(0);
      expect(t.logs).toEqual([]);
    },
  );

  it.each(SERVER_ROUTES)(
    "/%s : la limite atteinte, la demande suivante est refusée",
    async (route) => {
      const t = setup();
      await t.exhaust(route);
      expect(await t.post(route)).toEqual(TOO_MANY);
      expect(t.names()).toEqual(["prendre_jeton"]);
      expect(t.reads.body).toBe(0);
    },
  );
});

describe("la fenêtre de débit", () => {
  function feedback() {
    const t = setup();
    t.db.answer("donner_avis", () => true);
    t.db.table("etats_joueur", () => ({ data: null, error: null }));
    return t;
  }
  const AVIS = { rating: 4, text: "", lang: "fr" };

  it("compte par joueur et par chemin, puis se rouvre à la fenêtre suivante", async () => {
    const t = feedback();
    const { max, windowSeconds } = RATE_LIMITS.avis;
    for (let i = 0; i < max; i += 1) expect((await t.post("avis", AVIS)).status).toBe(200);
    expect(await t.post("avis", AVIS)).toEqual(TOO_MANY);
    // Un autre joueur, et un autre chemin du même joueur, ne sont pas touchés.
    expect((await t.post("avis", AVIS, "AUTRE")).status).toBe(200);
    t.db.answer("lire_planches", () => []);
    expect((await t.post("musee")).status).toBe(200);
    t.time.now += windowSeconds * 1000 - 1;
    expect(await t.post("avis", AVIS)).toEqual(TOO_MANY);
    t.time.now += 1;
    expect((await t.post("avis", AVIS)).status).toBe(200);
    expect(t.db.argsOf("donner_avis")).toHaveLength(max + 2);
  });

  it("une demande refusée ne repousse pas la fenêtre", async () => {
    const t = feedback();
    await t.exhaust("avis");
    for (let i = 0; i < 50; i += 1) expect((await t.post("avis", AVIS)).status).toBe(429);
    t.time.now += RATE_LIMITS.avis.windowSeconds * 1000;
    expect((await t.post("avis", AVIS)).status).toBe(200);
  });
});

describe("le jeton qui ne vient pas", () => {
  it("un chemin inconnu : 404, sans jeton pris ni rien d'autre lu", async () => {
    const t = setup();
    const reply = await t.post("ailleurs");
    expect(reply).toEqual({ status: 404, headers: JSON_HEADERS, body: { error: "path" } });
    expect(t.names()).toEqual([]);
    expect(t.reads.body).toBe(0);
  });

  it("une panne de la base au moment du jeton : 500 et le journal, rien d'autre", async () => {
    const t = setup();
    const failure = { message: "débits" };
    t.db.fail("prendre_jeton", failure);
    const reply = await t.post("etat");
    expect(reply).toEqual({ status: 500, headers: JSON_HEADERS, body: { error: "server" } });
    expect(t.names()).toEqual(["prendre_jeton"]);
    expect(t.logs).toEqual([failure]);
  });

  it("une réponse illisible de la base : 500, jamais un passage ni un refus au hasard", async () => {
    const t = setup();
    t.db.answer("prendre_jeton", () => "oui");
    const reply = await t.post("ordre");
    expect(reply.status).toBe(500);
    expect(t.names()).toEqual(["prendre_jeton"]);
    expect(t.logs).toHaveLength(1);
  });
});

describe("sans session valide", () => {
  const REFUSED = { status: 401, headers: JSON_HEADERS, body: { error: "auth" } };
  const bearing = (payload: string) => `Bearer ${segment({ alg: "ES256" })}.${payload}.signature`;

  it.each([
    ["rien", ""],
    ["la clé publique d'aujourd'hui", "Bearer sb_publishable_abc"],
    ["la clé publique d'avant, un jeton sans joueur", bearing(segment({ role: "anon" }))],
    [
      "un jeton sans signature",
      `Bearer e30.${segment({ sub: "10000000-0000-4000-8000-000000000001" })}`,
    ],
    ["un joueur vide", bearing(segment({ sub: "" }))],
    ["un joueur qui n'est pas un identifiant", bearing(segment({ sub: "joueur-1" }))],
    ["un joueur démesuré", bearing(segment({ sub: "a".repeat(65) }))],
    ["un joueur qui n'est pas un texte", bearing(segment({ sub: 12 }))],
    ["une charge qui n'est pas un objet", bearing(segment("10000000-0000-4000-8000-000000000001"))],
    ["une charge illisible", bearing("%%%")],
    [
      "du texte qui n'est pas du JSON",
      bearing(toB64url(utf8("10000000-0000-4000-8000-000000000001"))),
    ],
    [
      "un jeton démesuré",
      bearing(segment({ sub: "10000000-0000-4000-8000-000000000001", trop: "a".repeat(10_000) })),
    ],
  ])("%s : 401, sans appel ni à la base ni au service des comptes", async (_, authorization) => {
    const t = setup();
    expect(await t.send("etat", {}, authorization)).toEqual(REFUSED);
    expect(t.names()).toEqual([]);
    expect(t.reads.body).toBe(0);
    expect(t.logs).toEqual([]);
  });

  it("une session fermée est refusée, puis limitée sans plus rien demander au service des comptes", async () => {
    const t = setup();
    const { max } = RATE_LIMITS.avis;
    for (let i = 0; i < max; i += 1) expect(await t.post("avis", {}, "FERME")).toEqual(REFUSED);
    for (let i = 0; i < 20; i += 1) expect(await t.post("avis", {}, "FERME")).toEqual(TOO_MANY);
    expect(t.names().filter((name) => name === "getUser")).toHaveLength(max);
    expect(t.reads.body).toBe(0);
  });

  it("une session fermée ne ferme la porte à personne d'autre", async () => {
    const t = setup();
    t.db.answer("lire_planches", () => []);
    for (let i = 0; i < RATE_LIMITS.musee.max + 5; i += 1) await t.post("musee", {}, "FERME");
    expect((await t.post("musee", {}, "JETON")).status).toBe(200);
  });

  it("un compte qui n'existe plus : 401, ni panne au journal, ni appel au service des comptes", async () => {
    const t = setup();
    t.db.fail("prendre_jeton", { code: "23503", message: "compte disparu" });
    expect(await t.post("etat")).toEqual(REFUSED);
    expect(t.names()).toEqual(["prendre_jeton"]);
    expect(t.logs).toEqual([]);
  });

  it.each([400, 401, 403, 404])(
    "un jeton refusé par le service des comptes (%i) : 401, rien au journal",
    async (status) => {
      const t = setup();
      t.auth.failUser("JETON", { message: "refus", status });
      expect(await t.post("etat")).toEqual(REFUSED);
      expect(t.logs).toEqual([]);
    },
  );

  it.each([
    ["coupé", { message: "réseau", status: 0 }],
    ["débordé", { message: "trop", status: 429 }],
    ["en panne", { message: "panne", status: 503 }],
    ["illisible", { message: "inconnue" }],
  ])("le service des comptes %s : 500 et le journal", async (_, error) => {
    const t = setup();
    t.auth.failUser("JETON", error);
    const down = { status: 500, headers: JSON_HEADERS, body: { error: "server" } };
    expect(await t.post("etat")).toEqual(down);
    expect(t.logs).toEqual([error]);
    expect(t.names()).toEqual(["prendre_jeton", "getUser"]);
  });

  it("une réponse du service des comptes sans joueur : 500 et le journal", async () => {
    const t = setup();
    t.auth.failUser("JETON", null);
    expect((await t.post("etat")).status).toBe(500);
    expect(t.logs).toHaveLength(1);
  });

  it("un jeton qui dit un joueur et en prouve un autre : 401", async () => {
    const t = setup();
    const said = signedToken(ACCOUNTS, "AUTRE").replace("AUTRE", "JETON");
    expect(await t.send("musee", {}, `Bearer ${said}`)).toEqual(REFUSED);
    expect(t.names()).toEqual(["prendre_jeton", "getUser"]);
  });
});
