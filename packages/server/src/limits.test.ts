// Le contrôle de la règle B-08 : chaque chemin du serveur a sa limite de débit, écrite dans
// `data`, tenue par la base (`prendre_jeton`) et vérifiée avant tout autre travail. Le test
// parcourt la liste des chemins : un chemin ajouté sans limite n'y échappe pas.
import { DAY_MS } from "@o27/core";
import { RATE_LIMITS, SERVER_ROUTES } from "@o27/data";
import { describe, expect, it } from "vitest";
import { createFakeAuth, createFakeDb } from "./fake-db";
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

function setup() {
  const db = createFakeDb();
  const time = { now: NOW };
  const logs: unknown[] = [];
  const reads = { body: 0 };
  db.table("saisons", () => ({ data: SEASON, error: null }));
  const auth = createFakeAuth(db.calls, {
    JETON: { id: "joueur-1", is_anonymous: true },
    AUTRE: { id: "joueur-2", is_anonymous: true },
  });
  const game = createGame({
    db,
    auth,
    clock: () => time.now,
    newSeed: () => 1,
    log: (error) => logs.push(error),
    waitUntil: () => undefined,
  });
  async function post(route: string, body: unknown = {}, token = "JETON") {
    const reply = await game({
      method: "POST",
      path: `/functions/v1/jeu/${route}`,
      authorization: `Bearer ${token}`,
      body: () => {
        reads.body += 1;
        return Promise.resolve(body);
      },
    });
    const parsed: unknown = reply.body === null ? null : JSON.parse(reply.body);
    return { status: reply.status, headers: reply.headers, body: parsed };
  }
  /** Use toute la fenêtre d'un chemin, comme l'auraient fait des demandes déjà passées. */
  async function exhaust(route: (typeof SERVER_ROUTES)[number], player = "joueur-1") {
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
  return { db, time, logs, reads, post, exhaust, names };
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
      expect(t.names()).toEqual(["getUser", "prendre_jeton"]);
      expect(t.db.argsOf("prendre_jeton")).toEqual([
        {
          p_joueur: "joueur-1",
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
      expect(t.names()).toEqual(["getUser", "prendre_jeton"]);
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
    expect(t.names()).toEqual(["getUser"]);
    expect(t.reads.body).toBe(0);
  });

  it("une panne de la base au moment du jeton : 500 et le journal, rien d'autre", async () => {
    const t = setup();
    const failure = { message: "débits" };
    t.db.fail("prendre_jeton", failure);
    const reply = await t.post("etat");
    expect(reply).toEqual({ status: 500, headers: JSON_HEADERS, body: { error: "server" } });
    expect(t.names()).toEqual(["getUser", "prendre_jeton"]);
    expect(t.logs).toEqual([failure]);
  });

  it("une réponse illisible de la base : 500, jamais un passage ni un refus au hasard", async () => {
    const t = setup();
    t.db.answer("prendre_jeton", () => "oui");
    const reply = await t.post("ordre");
    expect(reply.status).toBe(500);
    expect(t.names()).toEqual(["getUser", "prendre_jeton"]);
    expect(t.logs).toHaveLength(1);
  });
});
