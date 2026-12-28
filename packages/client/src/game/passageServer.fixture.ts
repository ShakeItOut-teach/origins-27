import { passageCodeFrom } from "@o27/core";
import { postTo } from "../addressBoot";
import { SESSION_KEY, START, keptServer, reachable, shelf, tabLocks } from "./keptServer.fixture";
import type { Answer, FakeShelf, Player } from "./keptServer.fixture";
import { toB64url } from "./newAddress";
import type { PassageDeps, PassageStorage } from "./passageCalls";
import { printOf } from "./passageCrypto";
import { createPassageDesk } from "./passageDesk";
import type { PassageDesk } from "./passageDesk";
import { passageStart } from "./passageRecord";
import type { SessionLocks } from "./session";

const LIFE = 15 * 60_000;
const P256 = { name: "ECDH", namedCurve: "P-256" } as const;

interface Row {
  readonly print: string;
  readonly code: string;
  readonly key: string;
  readonly salt: string;
  readonly pour: Player;
  de: Player | null;
  receipt: string | null;
  sealed: string;
  state: "open" | "ready" | "gone" | "off";
  until: number;
}

const bytes = (text: string) =>
  Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), (char) => char.charCodeAt(0));
const ascii = (text: string) => Uint8Array.from(text, (char) => char.charCodeAt(0));
const join = (...parts: readonly Uint8Array[]) =>
  Uint8Array.from(parts.flatMap((part) => [...part]));

async function draw(
  from: Uint8Array<ArrayBuffer>,
  salt: Uint8Array<ArrayBuffer>,
  info: Uint8Array<ArrayBuffer>,
  length: number,
) {
  const key = await crypto.subtle.importKey("raw", from, "HKDF", false, ["deriveBits"]);
  const how = { name: "HKDF", hash: "SHA-256", salt, info };
  return new Uint8Array(await crypto.subtle.deriveBits(how, key, length * 8));
}

async function seal(row: Row, text: string): Promise<string> {
  const { subtle } = crypto;
  const target = bytes(row.key);
  const pair = await subtle.generateKey(P256, true, ["deriveBits"]);
  const sender = new Uint8Array(await subtle.exportKey("raw", pair.publicKey));
  const other = await subtle.importKey("raw", target, P256, false, []);
  const how = { name: "ECDH", public: other };
  const shared = new Uint8Array(await subtle.deriveBits(how, pair.privateKey, 256));
  const info = join(ascii("WebPush: info\0"), target, sender);
  const secret = await draw(shared, bytes(row.salt), info, 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const raw = await draw(secret, salt, ascii("Content-Encoding: aes128gcm\0"), 16);
  const iv = await draw(secret, salt, ascii("Content-Encoding: nonce\0"), 12);
  const key = await subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt"]);
  const plain = join(ascii(text), Uint8Array.of(2));
  const closed = new Uint8Array(await subtle.encrypt({ name: "AES-GCM", iv }, key, plain));
  return toB64url(join(salt, Uint8Array.of(0, 0, 16, 0, sender.length), sender, closed));
}

const hash = (secret: unknown): Promise<string> => printOf(crypto, String(secret));
const say = (status: string, more = {}): Answer => [200, { status, ...more }];
const isPending = ({ state }: Row): boolean => state === "open" || state === "ready";

interface Time {
  now: number;
}

function shut(row: Row | undefined, pour: Player, closes: boolean, now: number): Answer | null {
  if (row === undefined || (row.state === "gone" && row.sealed === "")) return say("unknown");
  if (row.state !== "gone" && row.pour !== pour && !closes) return say("unknown");
  if (isPending(row) && (closes || row.until <= now)) row.state = "off";
  return row.state === "off" ? say("expired") : null;
}

function asking(rows: Row[], time: Time, kept: Set<string>) {
  let count = 0;
  const alive = (row: Row): boolean => row.until > time.now;
  const cardOf = ({ id, game }: Player) => ({ name: id, level: game ?? 1, since: START });

  const open = (pour: Player, body: Record<string, unknown>): Answer => {
    const known = rows.find((row) => row.print === body.ouvrir);
    if (known !== undefined)
      return known.pour === pour && known.state === "open" && alive(known)
        ? say("open", { code: known.code, left: known.until - time.now })
        : say("expired");
    for (const row of rows) if (row.pour === pour && isPending(row)) row.state = "off";
    count += 1;
    const code = passageCodeFrom(Uint8Array.of(count, 1, 2, 3, 4, 5, 6));
    const [print, key, salt] = [body.ouvrir, body.cle, body.sel].map(String);
    rows.push({
      ...{ print: print ?? "", key: key ?? "", salt: salt ?? "", code, pour },
      ...{ de: null, receipt: null, sealed: "", state: "open", until: time.now + LIFE },
    });
    return say("open", { code, left: LIFE });
  };
  const wait = async (pour: Player, body: Record<string, unknown>): Promise<Answer> => {
    const closes = "fermer" in body;
    const print = await hash(closes ? body.fermer : body.attendre);
    const row = rows.find((one) => one.print === print);
    const refused = shut(row, pour, closes, time.now);
    if (refused !== null || row === undefined) return refused ?? say("unknown");
    if (row.state === "open") return say("waiting", { code: row.code, left: row.until - time.now });
    const isEmpty = pour.harvests === 0 && pour.email === null;
    if (row.state === "ready" && !isEmpty && body.choisi !== true && row.de !== null)
      return say("choice", { coming: cardOf(row.de), here: cardOf(pour) });
    row.state = "gone";
    return say("moved", { sealed: row.sealed, empty: isEmpty, other: row.pour !== pour });
  };
  const back = async (body: Record<string, unknown>): Promise<Answer> => {
    const receipt = await hash(body.reprendre);
    const row = rows.find((one) => one.receipt === receipt);
    if (row === undefined) {
      if (body.annuler === true) kept.add(receipt);
      return say("unknown");
    }
    if (row.state === "gone") return say("gone");
    if (row.state === "ready" && alive(row) && body.annuler !== true) return say("waiting");
    row.state = "off";
    return say("kept");
  };
  const finish = async (body: Record<string, unknown>): Promise<Answer> => {
    const print = await hash(body.finir);
    const row = rows.find((one) => one.print === print && one.state === "gone");
    if (row !== undefined) row.sealed = "";
    return say("done");
  };

  return { open, wait, back, finish };
}

function look(row: Row | undefined, player: Player, now: number): Answer {
  if (row === undefined) return say("wrong");
  if (row.pour === player) return say("same");
  return row.state === "open" && row.until > now ? say("open", { minutes: 2 }) : say("expired");
}

type Asker = Parameters<ReturnType<typeof keptServer>["more"]["set"]>[1];

function giving(rows: readonly Row[], time: Time, kept: ReadonlySet<string>): Asker {
  const alive = (row: Row): boolean => row.until > time.now;
  return async ({ player, body, access }) => {
    const row = rows.filter((one) => one.code === (body.voir ?? body.donner)).at(-1);
    if ("voir" in body) return look(row, player, time.now);
    const given = rows.find((one) => one.receipt === body.recu);
    if (given?.state === "gone") return say("gone");
    if (given !== undefined)
      return given.state === "ready" && alive(given)
        ? say("ready", { left: given.until - time.now })
        : say("expired");
    if (kept.has(String(body.recu)) || row?.state !== "open" || !alive(row)) return say("expired");
    const sealed = await seal(row, JSON.stringify({ access, refresh: body.jeton }));
    const until = time.now + LIFE;
    for (const other of rows)
      if (other.de === player && other.state === "ready") other.state = "off";
    Object.assign(row, { de: player, receipt: body.recu, state: "ready", sealed, until });
    return say("ready", { left: LIFE });
  };
}

function breaker({ watchers }: Pick<ReturnType<typeof keptServer>, "watchers">) {
  return (path: string, nth: number, cut: 500 | "lost") => {
    let seen = 0;
    watchers.push((called) => {
      const last = called.slice(called.lastIndexOf("/") + 1);
      if (last !== path && !(path === "grant_type" && called.includes(path))) return null;
      seen += 1;
      return seen === nth ? cut : null;
    });
    return () => seen >= nth;
  };
}

export function passageServer() {
  const server = keptServer();
  const rows: Row[] = [];
  const time = { now: START };
  const erased: string[] = [];
  const kept = new Set<string>();
  const { open, wait, back, finish } = asking(rows, time, kept);
  server.more.set("passage", ({ player, body }) => {
    if ("ouvrir" in body) return open(player, body);
    if ("attendre" in body || "fermer" in body) return wait(player, body);
    return "reprendre" in body ? back(body) : finish(body);
  });
  server.more.set("passage-code", giving(rows, time, kept));
  server.more.set("supprimer", ({ player }) => {
    server.players.delete(player.id);
    erased.push(player.id);
    return [200, { deleted: true }];
  });
  const expire = (access?: string): void => {
    if (access === undefined) server.accesses.clear();
    else server.accesses.delete(access);
  };
  return { ...server, rows, time, erased, expire, breakOnce: breaker(server) };
}

export type PassageServer = ReturnType<typeof passageServer>;

export interface Device {
  readonly storage: FakeShelf & PassageStorage;
  readonly locks: SessionLocks | undefined;
  readonly newApp: boolean;
}

export function device(session: unknown = null, newApp = false): Device {
  const base = shelf(session === null ? {} : { [SESSION_KEY]: JSON.stringify(session) });
  const storage = Object.assign(base, {
    removeItem: (key: string) => {
      base.items.delete(key);
    },
  });
  return { storage, locks: tabLocks(), newApp };
}

export function depsOf(server: PassageServer, { storage, locks }: Device): PassageDeps {
  const browser = { fetch: server.fetchLike, later: () => undefined };
  return {
    ...{ storage, locks, crypto, now: () => server.time.now },
    post: postTo({ url: "https://serveur.test", key: "k" }, browser),
  };
}

export function slipIn(server: PassageServer, text: string, act: () => void): PassageServer {
  let isDone = false;
  const fetchLike: typeof fetch = async (input, init) => {
    const reply = await server.fetchLike(input, init);
    const body = typeof init?.body === "string" ? init.body : "";
    if (isDone || !`${typeof input === "string" ? input : ""} ${body}`.includes(text)) return reply;
    isDone = true;
    act();
    return reply;
  };
  return { ...server, fetchLike };
}

export interface Page {
  readonly desk: PassageDesk | null;
  readonly played: () => boolean;
  readonly rest: () => Promise<string>;
}

export function openGate(server: PassageServer, at: Device): Page {
  const start = passageStart(at.storage, { newApp: at.newApp, link: "none" });
  let playing = start === null || start === "finish";
  const desk =
    start === null || start === "finish"
      ? null
      : createPassageDesk(depsOf(server, at), start, () => {
          playing = true;
        });
  return {
    desk,
    played: () => playing,
    async rest() {
      while (desk !== null && desk.waits() !== null && !playing)
        await new Promise((r) => setTimeout(r, 0));
      return playing ? "play" : (desk?.view().kind ?? "play");
    },
  };
}

export { SESSION_KEY, START, reachable };
