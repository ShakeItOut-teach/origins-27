/**
 * Ce que partagent les tests de la porte d'entrée : une fausse base qui se comporte comme la
 * vraie pour une partie, et les valeurs connues des tests. Sert aux tests seulement.
 */
import { DAY_MS } from "@o27/core";
import { createFakeAuth, createFakeDb, signedToken } from "./fake-db";
import type { FakeAccounts, FakeDb, SeasonRow } from "./fake-db";
import { createGame } from "./router";

export const START = Date.UTC(2027, 0, 1);
export const NOW = START + 3 * DAY_MS + 3_600_000;
const SEASON = { id: 1, debut: new Date(START).toISOString(), graine: 27 };
export const INFO = { lang: "fr", device: "phone", installed: true, source: "discord" };
export const ORDER_ID = "00000000-0000-4000-8000-000000000001";

export const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
export const JSON_HEADERS = { ...CORS, "Content-Type": "application/json" };

export const BOB = {
  slot: 41,
  name: "Bobus maximus",
  hue: 200,
  tier: 4,
  zone: 0,
  scores: { power: 5000, cell: 4000, troops: 1000, loot: 0, defense: 0 },
  week: 0,
  contest: 0,
  seenAt: NOW - 60_000,
  family: "predation",
};

/** Un humain du monde 2 : il ne doit jamais apparaître dans la foule du monde 1. */
const CARL = { ...BOB, slot: 7, name: "Carolus secundus" };

export const MESSAGE = {
  id: 1,
  slot: 3,
  name: "Protomonas",
  text: "Bonjour",
  at: NOW - 1000,
  mine: true,
  reported: false,
};

const ACCOUNTS: FakeAccounts = {
  JETON: { id: "10000000-0000-4000-8000-000000000001", is_anonymous: true },
  ANCIEN: { id: "30000000-0000-4000-8000-000000000001", is_anonymous: true },
  COMPTE: { id: "40000000-0000-4000-8000-000000000001", is_anonymous: false },
  AUTRE: { id: "50000000-0000-4000-8000-000000000001", is_anonymous: false },
};

/** Les fonctions de la base qui ne font que noter, et celles du monde, des combats et de la clôture. */
function answerTheRest(db: FakeDb, worlds: ReadonlyMap<string, number>): void {
  for (const name of [
    "noter_visite",
    "noter_gestes",
    "noter_ordre",
    "noter_refus",
    "noter_mutation",
    "noter_terre",
    "noter_heros",
    "noter_heros_lot",
    "noter_reserve",
    "prevoir_notifications",
    "montrer_vitrine",
    "prendre_gisement",
    "rendre_gisement",
    "place_de",
    "trouver_attaque",
    "attaque_en_attente",
    "noter_attaques",
    "noter_renfort",
    "noter_espionnage",
    "porter_avis",
    "annoncer_heros",
  ]) {
    db.answer(name, () => null);
  }
  db.answer("monde_de", (a) => worlds.get(String(a.p_joueur)) ?? 1);
  db.answer("lire_foule_du_monde", (a) =>
    a.p_monde === 1
      ? { cards: [BOB], taken: { "d:1:1:5": "2000" } }
      : { cards: [CARL], taken: { "d:1:1:5": "7" } },
  );
  // Le Hall of Fame des saisons passées part avec la foule (ADR 0111) : aucune saison finie.
  db.answer("lire_palmares", () => []);
  db.answer("lire_annonces_heros", () => []);
  db.answer("attaques_dues", () => []);
  db.answer("effacer_saisons_finies", () => 0);
  db.answer("purger_signalements", () => 0);
  db.answer("purger_sanctions", () => 0);
  db.answer("purger_nouvelles_ami", () => 0);
  db.answer("purger_demandes_ami", () => 0);
  db.answer("purger_visiteurs", () => 0);
  db.answer("compter_rythmes", () => 0);
  db.answer("purger_noms", () => 0);
  db.answer("purger_signalements_nom", () => 0);
  db.answer("noms_caches", () => []);
  db.answer("lire_nom", () => null);
  db.answer("lire_planches", () => []);
  db.answer("sanction_a_voir", () => null);
  db.answer("compter_amis", () => null);
  db.answer("coffres_ami", () => 0);
  db.answer("avertissements_ami", () => null);
  db.answer("demandes_ami_recues", () => 0);
  db.answer("lire_demandes_ami", () => ({ recues: [], envoyees: [] }));
  db.answer("prendre_lot_a_figer", () => null);
  db.answer("ecrire_lot_fige", () => 0);
  // Le pas de la clôture (R-139, tâche A4) : rien à compter tant que le test ne le dit pas.
  db.answer("monde_a_compter", () => null);
  db.answer("lire_podium", () => ({ podium: null, joueur: null }));
  db.answer("lire_tournoi", () => null);
  db.answer("renforts_de", () => []);
  db.answer("regler_attaque", () => true);
}

function answerThePast(db: FakeDb) {
  const seasons: SeasonRow[] = [SEASON];
  const plates = new Map<string, unknown>();
  db.seasons(() => seasons);
  db.plates(() => plates);
  const noSeason = () => {
    seasons.length = 0;
  };
  return { seasons, plates, noSeason };
}

function answerGames(db: FakeDb) {
  const states = new Map<string, { etat: unknown; version: number }>();
  const outcomes = new Map<string, unknown>();

  db.table("etats_joueur", ({ joueur }) => {
    const wanted: readonly unknown[] = Array.isArray(joueur) ? joueur : [];
    const many = [...states].filter(([id]) => wanted.includes(id));
    const one = states.get(String(joueur)) ?? null;
    return {
      data: Array.isArray(joueur) ? many.map(([id, row]) => ({ joueur: id, ...row })) : one,
      error: null,
    };
  });
  db.table("ordres", (f) => {
    const found = outcomes.get(`${String(f.joueur)}/${String(f.id)}`);
    return { data: found === undefined ? null : { resultat: found }, error: null };
  });
  const write = (a: Readonly<Record<string, unknown>>): boolean => {
    const player = String(a.p_joueur);
    const current = states.get(player)?.version ?? 0;
    if (current !== a.p_version_attendue) return false;
    if (a.p_ordre !== null) {
      const key = `${player}/${typeof a.p_ordre === "string" ? a.p_ordre : ""}`;
      if (outcomes.has(key)) return false;
      outcomes.set(key, a.p_resultat);
    }
    states.set(player, { etat: a.p_etat, version: current + 1 });
    return true;
  };
  db.answer("enregistrer", write);
  return { states, write };
}

/** Une fausse base qui se comporte comme la vraie pour une partie : versions, ordres, places. */
export function setup() {
  const db = createFakeDb();
  const time = { now: NOW };
  const logs: unknown[] = [];
  const waiting: Promise<unknown>[] = [];
  const { states, write } = answerGames(db);
  let slots = 0;
  const past = answerThePast(db);
  /** Le monde de chaque joueur, tel que la base le dit ; le monde 1 par défaut. */
  const worlds = new Map<string, number>();

  db.answer("prendre_place", () => slots++);
  db.answer("accueillir_joueur", () => ({ place: slots++, naissance: null, hote: null }));
  answerTheRest(db, worlds);

  const auth = createFakeAuth(db.calls, ACCOUNTS);
  const game = createGame({
    db,
    auth,
    clock: () => time.now,
    newSeed: () => 42,
    log: (error) => logs.push(error),
    waitUntil: (work) => waiting.push(work),
  });

  async function send(method: string, route: string, body: unknown, token: string | null) {
    const reply = await game({
      method,
      path: `/functions/v1/jeu/${route}`,
      authorization: token === null ? null : `Bearer ${signedToken(ACCOUNTS, token)}`,
      body: () => Promise.resolve(body),
    });
    return {
      status: reply.status,
      headers: reply.headers,
      body: reply.body === null ? null : (JSON.parse(reply.body) as unknown),
    };
  }
  const post = (route: string, body: unknown = null, token: string | null = "JETON") =>
    send("POST", route, body, token);
  /** Les travaux lancés après la réponse, attendus jusqu'au bout. */
  const settle = async () => {
    await Promise.all(waiting);
  };
  const names = () => db.calls.map((call) => call.name);
  return {
    db,
    auth,
    time,
    logs,
    waiting,
    states,
    worlds,
    write,
    post,
    send,
    settle,
    names,
    ...past,
  };
}
