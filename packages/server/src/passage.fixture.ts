import { createPlayer, serializeState } from "@o27/core";
import { createFakeAuth, createFakeDb, signedToken } from "./fake-db";
import { platformCrypto, platformSubtle } from "./push.fixture";
import { utf8 } from "./push";
import { createGame } from "./router";

export const NOW = Date.UTC(2027, 0, 3);
const START = NOW - 5 * 86_400_000;

export const ACCOUNTS = {
  NAVIGATEUR: { id: "60000000-0000-4000-8000-000000000001", is_anonymous: true },
  APPLI: { id: "70000000-0000-4000-8000-000000000001", is_anonymous: true },
  AUTRE: { id: "80000000-0000-4000-8000-000000000001", is_anonymous: true },
} as const;
export type Who = keyof typeof ACCOUNTS;

interface Row {
  readonly preuve: string;
  readonly code: string | null;
  readonly cle: string;
  readonly sel: string;
  readonly pour: string | null;
  de: string | null;
  recu: string | null;
  secret: string;
  etat: "ouvert" | "pret" | "parti" | "annule";
  readonly cree: number;
  expire: number;
}

type Args = Readonly<Record<string, unknown>>;

const drop = (row: Row): void => {
  Object.assign(row, { etat: "annule", secret: "" });
};

interface World {
  readonly played: Set<string>;
  readonly taken: Set<string>;
  readonly names: Map<string, string>;
  readonly lost: Set<string>;
}

function shut(row: Row | undefined, a: Args): { readonly etat: string } | null {
  if (row === undefined || (row.etat === "parti" && row.secret === "")) return { etat: "inconnu" };
  if (row.etat !== "parti") {
    if (row.pour !== a.p_pour && a.p_fermer !== true) return { etat: "inconnu" };
    if (a.p_fermer === true || row.expire <= Number(a.p_maintenant)) drop(row);
  }
  return row.etat === "annule" ? { etat: "perime" } : null;
}

function asking(rows: Row[], { played, taken, names }: World) {
  const open = (a: Args): unknown => {
    const now = Number(a.p_maintenant);
    const known = rows.find((row) => row.preuve === a.p_preuve);
    if (known !== undefined)
      return known.etat === "ouvert" && known.expire > now
        ? { etat: "ouvert", code: known.code, expire: known.expire }
        : { etat: "fini" };
    const code = String(a.p_code);
    if (taken.delete(code) || rows.some((row) => row.code === code && row.etat === "ouvert"))
      return { etat: "pris" };
    rows
      .filter((row) => row.pour === a.p_pour && (row.etat === "ouvert" || row.etat === "pret"))
      .forEach(drop);
    const expire = now + Number(a.p_duree_ms);
    const [preuve, cle, sel, pour] = [a.p_preuve, a.p_cle, a.p_sel, a.p_pour].map(String);
    rows.push({
      ...{ preuve: preuve ?? "", cle: cle ?? "", sel: sel ?? "", pour: pour ?? "", code },
      ...{ de: null, recu: null, secret: "", etat: "ouvert", cree: now, expire },
    });
    return { etat: "ouvert", code, expire };
  };
  const wait = (a: Args): unknown => {
    const row = rows.find((one) => one.preuve === a.p_preuve);
    const refused = shut(row, a);
    if (refused !== null || row === undefined) return refused;
    if (row.etat === "ouvert") return { etat: "ouvert", code: row.code, expire: row.expire };
    const mine = played.has(String(a.p_pour));
    if (row.etat === "pret" && mine && a.p_choisi !== true)
      return {
        ...{ etat: "choix", de: row.de, debut_de: START, debut_pour: START + 5 },
        nom_de: names.get(String(row.de)) ?? null,
        nom_pour: names.get(String(a.p_pour)) ?? null,
      };
    row.etat = "parti";
    return { etat: "parti", secret: row.secret, vide: !mine, autre: row.pour !== a.p_pour };
  };
  const finish = (a: Args): unknown => {
    const row = rows.find((one) => one.preuve === a.p_preuve && one.etat === "parti");
    if (row !== undefined) row.secret = "";
    return null;
  };
  return { open, wait, finish };
}

function giving(rows: Row[]) {
  const look = (a: Args): unknown => {
    const row = rows.filter((one) => one.code === a.p_code).at(-1);
    if (row === undefined) return { etat: "inconnu" };
    if (row.pour === a.p_joueur) return { etat: "meme" };
    if (row.etat !== "ouvert" || row.expire <= Number(a.p_maintenant)) return { etat: "perime" };
    return { etat: "ouvert", cle: row.cle, sel: row.sel, cree: row.cree };
  };
  const give = (a: Args): unknown => {
    const known = rows.find((row) => row.recu === a.p_recu);
    const now = Number(a.p_maintenant);
    if (known !== undefined) {
      if (known.de !== a.p_de) return { etat: "perime" };
      if (known.etat === "parti") return { etat: "parti" };
      return known.etat === "pret" && known.expire > now
        ? { etat: "donne", expire: known.expire }
        : { etat: "perime" };
    }
    const row = rows.find(
      (one) => one.code === a.p_code && one.cle === a.p_cle && one.etat === "ouvert",
    );
    if (row === undefined || row.expire <= now) return { etat: "perime" };
    rows.filter((one) => one.de === a.p_de && one.etat === "pret").forEach(drop);
    Object.assign(row, { etat: "pret", de: a.p_de, recu: a.p_recu, secret: a.p_secret });
    row.expire = now + Number(a.p_duree_ms);
    return { etat: "donne", expire: row.expire };
  };
  const back = (a: Args): unknown => {
    const row = rows.find((one) => one.recu === a.p_recu);
    if (row === undefined) {
      const [recu, now] = [String(a.p_recu), Number(a.p_maintenant)];
      if (a.p_annuler === true)
        rows.push({
          ...{ preuve: recu, code: null, cle: "", sel: "", pour: null, de: null, recu },
          ...{ secret: "", etat: "annule", cree: now, expire: now },
        });
      return "inconnu";
    }
    if (row.etat === "parti") return "parti";
    const waiting = row.etat === "pret" && row.expire > Number(a.p_maintenant);
    if (waiting && a.p_annuler !== true) return "attente";
    drop(row);
    return "garde";
  };
  return { look, give, back };
}

export function setup(options: { readonly withCrypto?: boolean } = {}) {
  const db = createFakeDb();
  const world: World = { played: new Set(), taken: new Set(), names: new Map(), lost: new Set() };
  const rows: Row[] = [];
  const table = { ...asking(rows, world), ...giving(rows) };
  const time = { now: NOW };
  const logs: unknown[] = [];
  db.answer("ouvrir_passage", table.open);
  db.answer("voir_passage", table.look);
  db.answer("donner_passage", table.give);
  db.answer("attendre_passage", table.wait);
  db.answer("reprendre_passage", table.back);
  db.answer("finir_passage", table.finish);
  db.table("etats_joueur", ({ joueur }) => ({
    data: (joueur as readonly string[])
      .map((id, index) => ({
        joueur: id,
        etat: JSON.parse(serializeState(createPlayer(index + 3, START, START))) as unknown,
      }))
      .filter((row) => !world.lost.has(row.joueur)),
    error: null,
  }));
  const game = createGame({
    ...{ db, clock: () => time.now, newSeed: () => 1, waitUntil: () => undefined },
    auth: createFakeAuth(db.calls, ACCOUNTS),
    log: (error) => logs.push(error),
    ...(options.withCrypto === false ? {} : { passage: { ...platformCrypto, digest } }),
  });
  async function post(path: "passage" | "passage-code", who: Who, body: unknown) {
    const reply = await game({
      method: "POST",
      path: `/functions/v1/jeu/${path}`,
      authorization: `Bearer ${signedToken(ACCOUNTS, who)}`,
      body: () => Promise.resolve(body),
    });
    const said = JSON.parse(reply.body ?? "null") as Readonly<Record<string, unknown>>;
    return { status: reply.status, body: said };
  }
  return { db, rows, ...world, time, logs, post };
}

function digest(algorithm: string, data: Uint8Array): Promise<ArrayBuffer> {
  const run = Reflect.get(platformSubtle, "digest") as (
    algorithm: string,
    data: Uint8Array,
  ) => Promise<ArrayBuffer>;
  return run.call(platformSubtle, algorithm, data);
}

export async function printOf(secret: string): Promise<string> {
  const bytes = new Uint8Array(await digest("SHA-256", utf8(secret)));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}
