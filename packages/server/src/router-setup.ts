/**
 * Ce que partagent les tests de la porte d'entrée : une fausse base qui se comporte comme la
 * vraie pour une partie, et les valeurs connues des tests. Sert aux tests seulement.
 */
import { DAY_MS } from "@o27/core";
import { createFakeAuth, createFakeDb } from "./fake-db";
import type { FakeDb } from "./fake-db";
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

const BOB = {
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

/** Une sortie des eaux, comme la base l'écrit avec la partie qui la lance, et son monde. */
interface Sortie {
  readonly slot: number;
  readonly at: number;
  readonly world: number;
}

/** Les sorties des eaux d'un monde, dans l'ordre de leur arrivée, comme la base les rend. */
function landingsOf(sorties: ReadonlyMap<string, Sortie>, world: number) {
  return [...sorties.values()]
    .filter((sortie) => sortie.world === world)
    .sort((one, other) => one.at - other.at || one.slot - other.slot)
    .map(({ slot, at }) => ({ slot, at }));
}

/** Les fonctions de la base qui ne font que noter, et celles du monde, des combats et de la clôture. */
function answerTheRest(
  db: FakeDb,
  worlds: ReadonlyMap<string, number>,
  sorties: ReadonlyMap<string, Sortie>,
): void {
  for (const name of [
    "noter_visite",
    "noter_gestes",
    "noter_ordre",
    "noter_refus",
    "noter_mutation",
    "prevoir_notifications",
    "montrer_vitrine",
    "prendre_gisement",
    "place_de",
    "trouver_attaque",
    "attaque_en_attente",
    "noter_attaque",
    "noter_renfort",
    "noter_espionnage",
  ]) {
    db.answer(name, () => null);
  }
  db.answer("monde_de", (a) => worlds.get(String(a.p_joueur)) ?? 1);
  db.answer("lire_foule_du_monde", (a) =>
    a.p_monde === 1
      ? { cards: [BOB], taken: { "d:1:1:5": "2000" }, landings: landingsOf(sorties, 1) }
      : { cards: [CARL], taken: { "d:1:1:5": "7" }, landings: landingsOf(sorties, 2) },
  );
  db.answer("attaques_dues", () => []);
  db.answer("effacer_saisons_finies", () => 0);
  db.answer("purger_signalements", () => 0);
  db.answer("purger_sanctions", () => 0);
  db.answer("sanction_a_voir", () => null);
  db.answer("prendre_lot_a_figer", () => null);
  db.answer("ecrire_lot_fige", () => 0);
  // Le pas de la clôture (R-139, tâche A4) : rien à compter tant que le test ne le dit pas.
  db.answer("monde_a_compter", () => null);
  db.answer("lire_podium", () => ({ podium: null, joueur: null }));
  db.answer("renforts_de", () => []);
  db.answer("regler_attaque", () => true);
}

/** Ce que la fausse base garde : parties, ordres traités, mondes, sorties des eaux. */
interface Kept {
  readonly states: Map<string, { etat: unknown; version: number }>;
  readonly outcomes: Map<string, unknown>;
  readonly worlds: ReadonlyMap<string, number>;
  readonly sorties: Map<string, Sortie>;
}

/** `enregistrer` : la version vérifiée, l'ordre noté une fois, la partie écrite d'un coup. */
function answerSave(db: FakeDb, { states, outcomes, worlds, sorties }: Kept): void {
  db.answer("enregistrer", (a) => {
    const player = String(a.p_joueur);
    const current = states.get(player)?.version ?? 0;
    if (current !== a.p_version_attendue) return false;
    if (a.p_ordre !== null) {
      const key = `${player}/${typeof a.p_ordre === "string" ? a.p_ordre : ""}`;
      if (outcomes.has(key)) return false;
      outcomes.set(key, a.p_resultat);
    }
    states.set(player, { etat: a.p_etat, version: current + 1 });
    // Comme le déclencheur de la base : une sortie des eaux lancée est écrite avec la partie.
    const etat = a.p_etat as { slot?: number; apex?: { endsAt?: number } | null };
    const endsAt = etat.apex?.endsAt;
    if (typeof endsAt === "number" && typeof etat.slot === "number") {
      sorties.set(player, { slot: etat.slot, at: endsAt, world: worlds.get(player) ?? 1 });
    }
    return true;
  });
}

/** Une fausse base qui se comporte comme la vraie pour une partie : versions, ordres, places. */
export function setup() {
  const db = createFakeDb();
  const time = { now: NOW };
  const logs: unknown[] = [];
  const waiting: Promise<unknown>[] = [];
  const states = new Map<string, { etat: unknown; version: number }>();
  const outcomes = new Map<string, unknown>();
  let slots = 0;
  let season: unknown = SEASON;
  /** Le monde de chaque joueur, tel que la base le dit ; le monde 1 par défaut. */
  const worlds = new Map<string, number>();
  /** Les sorties des eaux écrites par la base, par joueur. */
  const sorties = new Map<string, Sortie>();

  db.table("saisons", () => ({ data: season, error: null }));
  db.table("etats_joueur", (f) => ({ data: states.get(String(f.joueur)) ?? null, error: null }));
  db.table("ordres", (f) => {
    const found = outcomes.get(`${String(f.joueur)}/${String(f.id)}`);
    return { data: found === undefined ? null : { resultat: found }, error: null };
  });
  db.answer("prendre_place", () => slots++);
  answerSave(db, { states, outcomes, worlds, sorties });
  answerTheRest(db, worlds, sorties);

  const auth = createFakeAuth(db.calls, {
    JETON: { id: "joueur-1", is_anonymous: true },
    ANCIEN: { id: "anonyme-2", is_anonymous: true },
    COMPTE: { id: "compte-3", is_anonymous: false },
    AUTRE: { id: "compte-4", is_anonymous: false },
  });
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
      authorization: token === null ? null : `Bearer ${token}`,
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
  const noSeason = () => {
    season = null;
  };
  /** Les sorties des eaux d'un monde, telles que la base les rend. */
  const landings = (world: number) => landingsOf(sorties, world);
  return {
    db,
    auth,
    time,
    logs,
    waiting,
    states,
    worlds,
    post,
    send,
    settle,
    names,
    noSeason,
    landings,
  };
}
