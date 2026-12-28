import { createPlayer, summarizeAbsence } from "@o27/core";
import { createApi } from "./api";
import type { Api, PageAddress } from "./api";
import { challengeOf } from "./link";
import { PREVIOUS_KEY, SESSION_KEY, isRecord, loadSession } from "./session";
import type { SessionLocks } from "./session";

export const START = 1_000_000;
const TOKEN_PATH = "/auth/v1/token?grant_type=";

export interface Player {
  readonly id: string;
  email: string | null;
  harvests: number;
  game: number | null;
}

export type Answer = readonly [number, unknown];

export interface Asked {
  readonly player: Player;
  readonly access: string;
  readonly body: Record<string, unknown>;
}

interface Token {
  readonly player: string;
  state: "live" | "parent" | "dead";
  readonly child: string | null;
}

const base64url = (text: string): string =>
  btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

const jwt = (player: string, n: number): string =>
  `${base64url('{"alg":"HS256"}')}.${base64url(JSON.stringify({ sub: player, n }))}.${"signature".repeat(30)}`;

export function shelf(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));
  const watchers = new Set<(key: string) => void>();
  let room = Infinity;
  const size = (): number => [...items.values()].reduce((sum, { length }) => sum + length, 0);
  return {
    items,
    locks: tabLocks(),
    refuses: new Set<string>(),
    refusesOnce: new Set<string>(),
    watchers,
    fill: () => (room = size()),
    getItem: (key: string) => items.get(key) ?? null,
    setItem(key: string, value: string) {
      if (this.refusesOnce.delete(key) || this.refuses.has(key)) throw new Error("stockage plein");
      if (size() - (items.get(key) ?? "").length + value.length > room)
        throw new Error("stockage plein");
      items.set(key, value);
      for (const watcher of watchers) watcher(key);
    },
  };
}

export type FakeShelf = ReturnType<typeof shelf>;

export function tabLocks(): SessionLocks {
  const tails = new Map<string, Promise<unknown>>();
  return {
    request(name, run) {
      const next = (tails.get(name) ?? Promise.resolve()).then(run, run);
      tails.set(
        name,
        next.catch(() => undefined),
      );
      return next;
    },
  };
}

function tokenDesk(players: ReadonlyMap<string, Player>) {
  const tokens = new Map<string, Token>();
  const accesses = new Map<string, string>();
  const reused: string[] = [];
  let count = 0;

  const issue = (player: string, parent: string | null = null) => {
    count += 1;
    const pair = { access: jwt(player, count), refresh: `R${String(count)}` };
    if (parent !== null) tokens.set(parent, { player, state: "parent", child: pair.refresh });
    tokens.set(pair.refresh, { player, state: "live", child: null });
    accesses.set(pair.access, player);
    return pair;
  };

  const rotate = (refresh: string) => {
    const token = tokens.get(refresh);
    if (token === undefined || token.state === "dead" || !players.has(token.player)) return null;
    if (token.state === "live") return issue(token.player, refresh);
    reused.push(refresh);
    const child = token.child === null ? undefined : tokens.get(token.child);
    if (child?.state !== "live") return null;
    count += 1;
    const access = jwt(token.player, count);
    accesses.set(access, token.player);
    return { access, refresh: token.child };
  };

  return { tokens, accesses, reused, issue, rotate };
}

function movesGame(previous: Player, to: Player): boolean {
  if (previous.id === to.id || previous.email !== null || to.email === null) return false;
  if (previous.game === null || to.harvests > 0) return false;
  Object.assign(to, { game: previous.game, harvests: previous.harvests });
  Object.assign(previous, { game: null, harvests: 0 });
  return true;
}

const session = (pair: { readonly access: string; readonly refresh: string | null }) =>
  [200, { access_token: pair.access, refresh_token: pair.refresh }] as const;

function holdDesk() {
  const holds: { readonly text: string; readonly until: Promise<void> }[] = [];
  return {
    heldBack: async (body: unknown): Promise<void> => {
      await holds.find(({ text }) => JSON.stringify(body).includes(text))?.until;
    },
    hold: (text: string): (() => void) => {
      let release = (): void => undefined;
      const until = new Promise<void>((resolve) => {
        release = resolve;
      });
      holds.push({ text, until });
      return release;
    },
  };
}

function authDesk(
  desk: Pick<ReturnType<typeof tokenDesk>, "issue" | "rotate"> & {
    readonly players: Map<string, Player>;
    readonly add: (id: string) => Player;
  },
) {
  const { players, issue, rotate, add } = desk;
  const flows = new Map<string, { readonly challenge: string; readonly player: string }>();

  const auth = async (path: string, body: Record<string, unknown>): Promise<Answer> => {
    if (path === "/auth/v1/signup") return session(issue(add(`neuf-${String(players.size)}`).id));
    if (path === `${TOKEN_PATH}pkce`) {
      const flow = flows.get(String(body.auth_code));
      if ((await challengeOf(String(body.code_verifier))) !== flow?.challenge) return [400, {}];
      flows.delete(String(body.auth_code));
      return session(issue(flow.player));
    }
    const pair = rotate(String(body.refresh_token));
    return pair === null ? [400, { error_code: "refresh_token_not_found" }] : session(pair);
  };

  const mail = (path: string, body: Record<string, unknown>): Answer => {
    const owner = [...players.values()].find((one) => one.email === body.email);
    if (path.startsWith("/auth/v1/user") && owner !== undefined)
      return [422, { error_code: "email_exists" }];
    if (owner === undefined) return [422, { error_code: "otp_disabled" }];
    flows.set("CODE", { challenge: String(body.code_challenge), player: owner.id });
    return [200, {}];
  };

  return { auth, mail };
}

export function keptServer() {
  const players = new Map<string, Player>();
  const calls: { readonly path: string; readonly body: unknown; readonly player: string }[] = [];
  const watchers: ((path: string) => number | "lost" | null)[] = [];
  const cuts = new Map<string, number | "lost">();
  const more = new Map<string, (asked: Asked) => Answer | Promise<Answer>>();
  const settings = { saysKept: true, resume: null as number | null };
  const { tokens, accesses, reused, issue, rotate } = tokenDesk(players);
  const { hold, heldBack } = holdDesk();
  let games = 1000;

  const add = (id: string, more: Partial<Player> = {}): Player => {
    const player = { id, email: null, harvests: 0, game: null, ...more };
    players.set(id, player);
    return player;
  };
  const { auth, mail } = authDesk({ players, issue, rotate, add });

  const resume = (from: string | undefined, to: Player): Answer => {
    const previous = from === undefined ? undefined : players.get(from);
    if (settings.resume !== null) return [settings.resume, { error: "ancien" }];
    if (previous === undefined) return [400, { error: "ancien" }];
    const said = (moved: boolean): Answer => {
      const kept = !moved && previous.id !== to.id && previous.harvests > 0;
      return [200, settings.saysKept ? { moved, kept } : { moved }];
    };
    return said(movesGame(previous, to));
  };

  const answer = async (
    path: string,
    body: Record<string, unknown>,
    token: string | null,
  ): Promise<Answer> => {
    if (path === "/auth/v1/signup" || path.startsWith(TOKEN_PATH)) return auth(path, body);
    if (path.startsWith("/auth/v1/")) return mail(path, body);
    const player = players.get(accesses.get(token ?? "") ?? "");
    if (player === undefined) return [401, {}];
    if (path.endsWith("/reprendre")) return resume(accesses.get(String(body.ancien)), player);
    const other = more.get(path.slice(path.lastIndexOf("/") + 1));
    if (other !== undefined) return other({ player, body, access: token ?? "" });
    player.game ??= games++;
    const state = createPlayer(player.game, START, START);
    return [200, { state, absence: summarizeAbsence(state, state) }];
  };

  const fetchLike = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const path = url.replace("https://serveur.test", "");
    const token = new Headers(init?.headers).get("Authorization")?.replace("Bearer ", "") ?? null;
    const raw: unknown = typeof init?.body === "string" ? JSON.parse(init.body) : {};
    const body = isRecord(raw) ? raw : {};
    calls.push({ path, body, player: accesses.get(token ?? "") ?? "" });
    const once = watchers.map((watcher) => watcher(path)).find((said) => said !== null);
    const cut = once ?? [...cuts].find(([part]) => path.includes(part))?.[1];
    if (typeof cut === "number") return new Response("{}", { status: cut });
    const [status, payload] = await answer(path, body, token);
    await heldBack(body);
    if (cut === "lost") throw new TypeError("réponse perdue");
    return new Response(JSON.stringify(payload), { status });
  }) as typeof fetch;

  return {
    ...{
      players,
      tokens,
      accesses,
      watchers,
      calls,
      reused,
      cuts,
      more,
      settings,
      add,
      issue,
      hold,
      fetchLike,
    },
    sentTo: (part: string) => calls.filter((call) => call.path.includes(part)),
    playerIn: (storage: FakeShelf, key: string) => {
      const kept = loadSession(storage, key);
      return kept === null ? null : (accesses.get(kept.access) ?? null);
    },
  };
}

export type KeptServer = ReturnType<typeof keptServer>;

export function openPage(
  server: KeptServer,
  storage: FakeShelf,
  more: {
    readonly address?: PageAddress;
    readonly former?: boolean;
    readonly locks?: SessionLocks | null;
    readonly now?: number;
    readonly onOtherPlayer?: () => void;
    readonly onDeadLink?: () => void;
  } = {},
): Api {
  const locks = more.locks === undefined ? storage.locks : more.locks;
  return createApi({
    former: more.former ?? false,
    url: "https://serveur.test",
    key: "k",
    fetch: server.fetchLike,
    storage,
    now: () => more.now ?? START,
    watch: (listener) => storage.watchers.add(listener),
    ...(more.address === undefined ? {} : { address: more.address }),
    ...(locks === null ? {} : { locks }),
    ...(more.onOtherPlayer === undefined ? {} : { onOtherPlayer: more.onOtherPlayer }),
    ...(more.onDeadLink === undefined ? {} : { onDeadLink: more.onDeadLink }),
  });
}

export function twoGames(harvests: { readonly a?: number; readonly b?: number } = {}) {
  const server = keptServer();
  server.add("A", { game: 11, harvests: harvests.a ?? 40 });
  server.add("B", { game: 22, harvests: harvests.b ?? 7, email: "ada@exemple.test" });
  const storage = shelf({ [SESSION_KEY]: JSON.stringify(server.issue("A")) });
  return { server, storage };
}

export async function askLink(server: KeptServer, storage: FakeShelf): Promise<void> {
  const page = openPage(server, storage);
  const sent = await page.account.linkEmail("ada@exemple.test", "https://jeu.test");
  if (sent !== "sent") throw new Error(`lien non envoyé : ${sent}`);
}

export const BACK: { readonly address: PageAddress } = {
  address: { search: "?code=CODE", hash: "" },
};

export const reachable = (server: KeptServer, storage: FakeShelf): readonly string[] => {
  const live = [...server.tokens].filter(([, token]) => token.state === "live");
  const text = [...storage.items.values()].join("\n");
  return [...new Set(live.filter(([key]) => text.includes(`"${key}"`)).map(([, t]) => t.player))];
};

export function openable(server: KeptServer, storages: readonly FakeShelf[]): readonly string[] {
  const text = storages.flatMap(({ items }) => [...items.values()]).join("\n");
  const works = (refresh: string): boolean => {
    const token = server.tokens.get(refresh);
    if (token?.state !== "parent") return token?.state === "live";
    return token.child !== null && server.tokens.get(token.child)?.state === "live";
  };
  const held = [...server.tokens].filter(([key]) => text.includes(`"${key}"`) && works(key));
  return [...new Set(held.map(([, { player }]) => player))];
}

export { PREVIOUS_KEY, SESSION_KEY };
