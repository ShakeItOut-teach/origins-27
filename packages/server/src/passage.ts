import {
  PASSAGE_CODE_LENGTH,
  deserializeState,
  passageCodeFrom,
  isPassageCode,
  shownName,
} from "@o27/core";
import { dataOf, isRecord, mustCall, unreadable } from "./db";
import type { DbClient } from "./db";
import { json, serverError, STATUS } from "./http";
import type { GameResponse } from "./http";
import { encryptPush, toB64url, utf8 } from "./push";
import type { PushCrypto } from "./push";

export const PASSAGE_MS = 15 * 60_000;
const DRAWS = 5;
const MINUTE_MS = 60_000;
const SECRET = /^[A-Za-z0-9_-]{43}$/;
const PRINT = /^[0-9a-f]{64}$/;
const KEY = /^[A-Za-z0-9_-]{87}$/;
const SALT = /^[A-Za-z0-9_-]{22}$/;
const CODE = new RegExp(`^[0-9]{${String(PASSAGE_CODE_LENGTH)}}$`);
const TOKEN = /^[A-Za-z0-9_.-]{1,1000}$/;

export interface PassageDeps {
  readonly db: DbClient;
  readonly clock: () => number;
  readonly log: (error: unknown) => void;
  readonly passage?:
    | (PushCrypto & {
        readonly digest: (algorithm: string, data: Uint8Array) => Promise<ArrayBuffer>;
      })
    | undefined;
}

type PassageCrypto = NonNullable<PassageDeps["passage"]>;

export interface PassageCaller {
  readonly playerId: string;
  readonly access: string;
}

export interface PassageGame {
  readonly name: string | null;
  readonly level: number | null;
  readonly since: number;
}

type Body = Readonly<Record<string, unknown>>;
type Shape = Readonly<Record<string, RegExp | "boolean">>;

const SHAPES = {
  open: { ouvrir: PRINT, cle: KEY, sel: SALT },
  wait: { attendre: SECRET, choisi: "boolean" },
  close: { fermer: SECRET },
  finish: { finir: SECRET },
  back: { reprendre: SECRET, annuler: "boolean" },
} as const satisfies Readonly<Record<string, Shape>>;

const CODE_SHAPES = {
  look: { voir: CODE },
  give: { donner: CODE, jeton: TOKEN, recu: PRINT },
} as const satisfies Readonly<Record<string, Shape>>;

function fits(body: unknown, shape: Shape): body is Body {
  if (!isRecord(body) || Object.keys(body).length !== Object.keys(shape).length) return false;
  return Object.entries(shape).every(([name, form]) => {
    const value = body[name];
    return form === "boolean"
      ? typeof value === "boolean"
      : typeof value === "string" && form.test(value);
  });
}

const textIn = (body: Body, name: string): string => String(body[name]);

async function printOf(crypto: PassageCrypto, secret: string): Promise<string> {
  const bytes = new Uint8Array(await crypto.digest("SHA-256", utf8(secret)));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function answerOf(value: unknown, what: string): Body & { readonly etat: string } {
  if (!isRecord(value) || typeof value.etat !== "string") throw unreadable(what);
  return { ...value, etat: value.etat };
}

function countIn(value: Body, name: string, what: string): number {
  const count = value[name];
  if (typeof count !== "number") throw unreadable(what);
  return count;
}

const said = (status: string, more: Body = {}): GameResponse =>
  json(STATUS.done, { status, ...more });

interface Ask {
  readonly deps: PassageDeps;
  readonly crypto: PassageCrypto;
  readonly caller: PassageCaller;
  readonly body: Body;
  readonly now: number;
}

async function open({ deps, crypto, caller, body, now }: Ask): Promise<GameResponse> {
  for (let draw = 0; draw < DRAWS; draw += 1) {
    const reply = answerOf(
      await mustCall(deps.db, "ouvrir_passage", {
        p_pour: caller.playerId,
        p_preuve: textIn(body, "ouvrir"),
        p_code: passageCodeFrom(crypto.random(PASSAGE_CODE_LENGTH)),
        p_cle: textIn(body, "cle"),
        p_sel: textIn(body, "sel"),
        p_maintenant: now,
        p_duree_ms: PASSAGE_MS,
      }),
      "ouvrir_passage",
    );
    if (reply.etat === "fini") return said("expired");
    if (reply.etat === "ouvert" && typeof reply.code === "string") {
      const left = countIn(reply, "expire", "ouvrir_passage") - now;
      return said("open", { code: reply.code, left });
    }
  }
  throw new Error("aucun code libre");
}

type Shown = Omit<PassageGame, "since">;

async function gamesOf(
  deps: PassageDeps,
  players: readonly string[],
): Promise<Readonly<Record<string, Shown>>> {
  const rows = dataOf(
    await deps.db.from("etats_joueur").select("joueur, etat").in("joueur", players),
  );
  if (!Array.isArray(rows)) throw unreadable("etats_joueur");
  const games = rows.filter(isRecord).map((row) => {
    const state = deserializeState(JSON.stringify(row.etat));
    const level = state.organelles.nucleus;
    return [String(row.joueur), { name: shownName(state), level }] as const;
  });
  return Object.fromEntries(games);
}

async function choice({ deps, caller }: Ask, reply: Body): Promise<GameResponse> {
  const from = reply.de;
  if (typeof from !== "string") throw unreadable("attendre_passage");
  const games = await gamesOf(deps, [from, caller.playerId]);
  const cardOf = (player: string, name: unknown, begun: string): PassageGame => ({
    ...{ level: null, ...games[player] },
    name: typeof name === "string" ? name : (games[player]?.name ?? null),
    since: countIn(reply, begun, "attendre_passage"),
  });
  return said("choice", {
    coming: cardOf(from, reply.nom_de, "debut_de"),
    here: cardOf(caller.playerId, reply.nom_pour, "debut_pour"),
  });
}

async function follow(ask: Ask, secret: string, closes: boolean): Promise<GameResponse> {
  const { deps, crypto, caller, body, now } = ask;
  const reply = answerOf(
    await mustCall(deps.db, "attendre_passage", {
      p_preuve: await printOf(crypto, secret),
      p_pour: caller.playerId,
      p_choisi: body.choisi === true,
      p_fermer: closes,
      p_maintenant: now,
    }),
    "attendre_passage",
  );
  if (reply.etat === "ouvert" && typeof reply.code === "string") {
    const left = countIn(reply, "expire", "attendre_passage") - now;
    return said("waiting", { code: reply.code, left });
  }
  if (reply.etat === "perime") return said("expired");
  if (reply.etat === "inconnu") return said("unknown");
  if (reply.etat === "choix") return choice(ask, reply);
  if (reply.etat !== "parti" || typeof reply.secret !== "string")
    throw unreadable("attendre_passage");
  const [empty, other] = [reply.vide === true, reply.autre === true];
  return said("moved", { sealed: reply.secret, empty, other });
}

const wait = (ask: Ask): Promise<GameResponse> => follow(ask, textIn(ask.body, "attendre"), false);
const close = (ask: Ask): Promise<GameResponse> => follow(ask, textIn(ask.body, "fermer"), true);

async function finish({ deps, crypto, body }: Ask): Promise<GameResponse> {
  const p_preuve = await printOf(crypto, textIn(body, "finir"));
  await mustCall(deps.db, "finir_passage", { p_preuve });
  return said("done");
}

const BACK: Readonly<Record<string, string>> = {
  parti: "gone",
  attente: "waiting",
  garde: "kept",
  inconnu: "unknown",
};

async function back({ deps, crypto, body, now }: Ask): Promise<GameResponse> {
  const reply = await mustCall(deps.db, "reprendre_passage", {
    p_recu: await printOf(crypto, textIn(body, "reprendre")),
    p_annuler: body.annuler === true,
    p_maintenant: now,
  });
  const status = BACK[String(reply)];
  if (status === undefined) throw unreadable("reprendre_passage");
  return said(status);
}

const LOOK: Readonly<Record<string, string>> = {
  inconnu: "wrong",
  perime: "expired",
  meme: "same",
};

async function lookAt({ deps, caller, now }: Ask, code: string) {
  return answerOf(
    await mustCall(deps.db, "voir_passage", {
      p_code: code,
      p_joueur: caller.playerId,
      p_maintenant: now,
    }),
    "voir_passage",
  );
}

async function look(ask: Ask): Promise<GameResponse> {
  const code = textIn(ask.body, "voir");
  if (!isPassageCode(code)) return said("wrong");
  const reply = await lookAt(ask, code);
  if (reply.etat === "ouvert") {
    const age = Math.max(0, ask.now - countIn(reply, "cree", "voir_passage"));
    return said("open", { minutes: Math.floor(age / MINUTE_MS) });
  }
  const status = LOOK[reply.etat];
  if (status === undefined) throw unreadable("voir_passage");
  return said(status);
}

const GIVE: Readonly<Record<string, string>> = {
  donne: "ready",
  perime: "expired",
  parti: "gone",
};

async function give(ask: Ask): Promise<GameResponse> {
  const { deps, crypto, caller, body, now } = ask;
  const code = textIn(body, "donner");
  const seen = await lookAt(ask, code);
  const { cle, sel } = seen;
  const session = utf8(JSON.stringify({ access: caller.access, refresh: textIn(body, "jeton") }));
  const open = seen.etat === "ouvert" && typeof cle === "string" && typeof sel === "string";
  const sealed = open ? await encryptPush(crypto, { p256dh: cle, auth: sel }, session) : null;
  if (open && sealed === null) return said("expired");
  const reply = answerOf(
    await mustCall(deps.db, "donner_passage", {
      p_code: code,
      p_cle: open ? cle : "",
      p_de: caller.playerId,
      p_recu: textIn(body, "recu"),
      p_secret: sealed === null ? "-" : toB64url(sealed),
      p_maintenant: now,
      p_duree_ms: PASSAGE_MS,
    }),
    "donner_passage",
  );
  const status = GIVE[reply.etat];
  if (status === undefined) throw unreadable("donner_passage");
  if (status !== "ready") return said(status);
  return said(status, { left: countIn(reply, "expire", "donner_passage") - now });
}

type Step = readonly [Shape, (ask: Ask) => Promise<GameResponse>];

const APP_STEPS: readonly Step[] = [
  [SHAPES.open, open],
  [SHAPES.wait, wait],
  [SHAPES.close, close],
  [SHAPES.finish, finish],
  [SHAPES.back, back],
];
const CODE_STEPS: readonly Step[] = [
  [CODE_SHAPES.look, look],
  [CODE_SHAPES.give, give],
];

const handled =
  (steps: readonly Step[]) =>
  async (deps: PassageDeps, caller: PassageCaller, body: unknown): Promise<GameResponse> => {
    const step = steps.find(([shape]) => fits(body, shape));
    if (step === undefined || !isRecord(body)) return json(STATUS.invalid, { status: "invalid" });
    const crypto = deps.passage;
    if (crypto === undefined) return serverError();
    try {
      return await step[1]({ deps, crypto, caller, body, now: deps.clock() });
    } catch (error) {
      deps.log(error);
      return serverError();
    }
  };

export const handlePassage = handled(APP_STEPS);
export const handlePassageCode = handled(CODE_STEPS);
