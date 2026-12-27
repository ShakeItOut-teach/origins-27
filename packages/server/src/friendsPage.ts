import { DAY_MS, advance, deserializeState } from "@o27/core";
import {
  FRIENDS,
  FRIEND_CODE_LENGTH,
  FRIEND_CODE_SIGNS,
  FriendCodeSchema,
  FriendsRequestSchema,
  SEASON_CLOSING,
} from "@o27/data";
import type { FriendLinkGesture, FriendsRequest } from "@o27/data";
import { dayOf } from "./community";
import { isCount, isRecord, mustCall, unreadable } from "./db";
import { FRIENDS_TIER, countFriends } from "./friendChests";
import type { CountDeps } from "./friendChests";
import { faceOf, nameOf, seatOf, spotOf, whereOf } from "./friendFace";
import type { FriendFace, FriendSpot, HostSpot, Row } from "./friendFace";
import { closeRaidWarning } from "./friendRaids";
import { answerFriend, askFriend, readFriendRequests } from "./friendRequests";
import type { FriendRequests } from "./friendRequests";
import { json, serverError, STATUS } from "./http";
import type { GameResponse } from "./http";
import { noteGestures } from "./notes";
import type { Repository } from "./service";

export interface FriendsPageDeps extends CountDeps {
  readonly newSeed: () => number;
  readonly repo: Pick<Repository, "load">;
}

interface Friend extends FriendFace, FriendSpot {
  readonly id: number;
  readonly counted?: boolean;
  readonly thisSeason?: boolean;
  readonly host?: true;
}

type NewsKind = "arrived" | "counted" | "ended" | "befriended";

interface FriendNews extends Pick<FriendSpot, "slot"> {
  readonly id: number;
  readonly kind: NewsKind;
  readonly name: string | null;
  readonly seen: boolean;
}

interface FriendsPage {
  readonly code: string | null;
  readonly counted: number;
  readonly paid: number;
  readonly chests: number;
  readonly friends: readonly Friend[];
  readonly news: readonly FriendNews[];
}

const CLOSED_PAGE: FriendsPage & FriendRequests = {
  code: null,
  counted: 0,
  paid: 0,
  chests: 0,
  friends: [],
  news: [],
  requests: [],
  sent: [],
};

const UNREAD_REQUESTS: FriendRequests = { requests: null, sent: null };

const CODE_TRIES = 5;

const NEWS_KINDS: ReadonlyMap<string, NewsKind> = new Map([
  ["arrive", "arrived"],
  ["compte", "counted"],
  ["fini", "ended"],
  ["ami", "befriended"],
]);

const bondOf = ({ compte, compte_saison, hote }: Row): Omit<Friend, keyof FriendFace | "id"> => ({
  ...(typeof compte === "boolean" ? { counted: compte } : {}),
  ...(typeof compte_saison === "boolean" ? { thisSeason: compte_saison } : {}),
  ...(hote === true ? { host: true } : {}),
});

function readFriend(row: unknown, tier: number): Friend {
  if (!isRecord(row) || !isCount(row.numero)) throw unreadable("lire_amis");
  return { id: row.numero, ...faceOf(row), ...spotOf(row, tier), ...bondOf(row) };
}

function readNews(row: unknown): readonly FriendNews[] {
  if (!isRecord(row) || !isCount(row.numero)) throw unreadable("lire_amis");
  const kind = typeof row.sorte === "string" ? NEWS_KINDS.get(row.sorte) : undefined;
  if (kind === undefined) return [];
  return [{ id: row.numero, kind, name: nameOf(row), ...seatOf(row), seen: row.vue === true }];
}

function readPage(value: unknown, tier: number): FriendsPage | null {
  if (value === null) return null;
  if (!isRecord(value)) throw unreadable("lire_amis");
  const { code, comptes: counted, payes: paid, coffres: chests } = value;
  const { amis: friends, nouvelles: news } = value;
  if (!isCount(counted) || !isCount(paid) || !isCount(chests)) throw unreadable("lire_amis");
  if (!Array.isArray(friends) || !Array.isArray(news)) throw unreadable("lire_amis");
  return {
    code: typeof code === "string" ? code : null,
    counted,
    paid,
    chests,
    friends: friends.map((row) => readFriend(row, tier)),
    news: news.flatMap(readNews),
  };
}

function noteLink(deps: FriendsPageDeps, tier: number, gesture: FriendLinkGesture): void {
  noteGestures(deps, dayOf(deps.clock()), tier, { [gesture]: 1 });
}

const newCode = (newSeed: () => number): string =>
  Array.from({ length: FRIEND_CODE_LENGTH }, () =>
    FRIEND_CODE_SIGNS.charAt(newSeed() % FRIEND_CODE_SIGNS.length),
  ).join("");

async function giveCode(deps: FriendsPageDeps, playerId: string, tier: number): Promise<string> {
  const codes = Array.from({ length: CODE_TRIES }, () => newCode(deps.newSeed));
  const given = FriendCodeSchema.safeParse(
    await mustCall(deps.db, "donner_code_ami", { p_joueur: playerId, p_codes: codes }),
  );
  if (!given.success) throw unreadable("donner_code_ami");
  if (codes.includes(given.data)) noteLink(deps, tier, "friendCodeGiven");
  return given.data;
}

export async function currentTier(
  deps: Pick<FriendsPageDeps, "clock" | "repo">,
  playerId: string,
): Promise<number | null> {
  const stored = await deps.repo.load(playerId);
  if (stored === null) return null;
  const state = deserializeState(stored.state);
  return advance(state, Math.max(deps.clock(), state.now)).state.tier;
}

async function openPage(
  deps: FriendsPageDeps,
  seasonId: number,
  playerId: string,
  tier: number,
): Promise<FriendsPage & FriendRequests> {
  await countFriends(deps, seasonId, playerId);
  const [found, asked] = await Promise.all([
    mustCall(deps.db, "lire_amis", {
      p_saison: seasonId,
      p_joueur: playerId,
      p_amis: FRIENDS.maxFriends,
      p_nouvelles: FRIENDS.newsShown,
    }),
    readFriendRequests(deps, { seasonId, playerId, tier }).catch((error: unknown) => {
      deps.log(error);
      return UNREAD_REQUESTS;
    }),
  ]);
  const page = readPage(found, tier);
  if (page === null) return CLOSED_PAGE;
  return { ...page, ...asked, code: page.code ?? (await giveCode(deps, playerId, tier)) };
}

async function placeHost(
  deps: FriendsPageDeps,
  seasonId: number,
  playerId: string,
  code: string,
): Promise<HostSpot> {
  const tier = await currentTier(deps, playerId);
  if (tier === null || tier < FRIENDS_TIER) return {};
  const args = { p_saison: seasonId, p_joueur: playerId, p_code: code };
  const found = await mustCall(deps.db, "situer_hote_ami", args);
  if (found === null) return {};
  const where = isRecord(found) ? whereOf(found) : null;
  if (where === null) throw unreadable("situer_hote_ami");
  return where;
}

async function lookAtHost(
  deps: FriendsPageDeps,
  seasonId: number,
  playerId: string,
  code: string,
): Promise<(FriendFace & HostSpot) | null> {
  const found = await mustCall(deps.db, "regarder_code_ami", { p_saison: seasonId, p_code: code });
  if (found === null) return null;
  if (!isRecord(found)) throw unreadable("regarder_code_ami");
  const where = await placeHost(deps, seasonId, playerId, code).catch((error: unknown) => {
    deps.log(error);
    return { slot: null };
  });
  return { ...faceOf(found), ...where };
}

async function answer(
  deps: FriendsPageDeps,
  seasonId: number,
  playerId: string,
  request: FriendsRequest,
): Promise<object> {
  if ("regarder" in request)
    return { host: await lookAtHost(deps, seasonId, playerId, request.regarder) };
  const tier = await currentTier(deps, playerId);
  const open = tier !== null && tier >= FRIENDS_TIER;
  if ("finir" in request) {
    if (open) {
      const args = { p_joueur: playerId, p_numero: request.finir };
      const ended = await mustCall(deps.db, "finir_ami", args);
      if (ended === true) noteLink(deps, tier, "friendEnded");
    }
    return {};
  }
  if ("vues" in request) {
    if (open) {
      await mustCall(deps.db, "voir_nouvelles_ami", {
        p_joueur: playerId,
        p_derniere: request.vues,
        p_sortes: [...NEWS_KINDS.keys()],
      });
    }
    return {};
  }
  if ("compris" in request) {
    if (open) await closeRaidWarning(deps, seasonId, playerId, tier, request.compris);
    return {};
  }
  const asker = open ? { seasonId, playerId, tier } : null;
  if ("demander" in request) return askFriend(deps, asker, request.demander);
  if ("repondre" in request) return answerFriend(deps, asker, request.repondre, request.accepte);
  return open ? openPage(deps, seasonId, playerId, tier) : CLOSED_PAGE;
}

export async function handleFriends(
  deps: FriendsPageDeps,
  seasonId: number,
  playerId: string,
  body: unknown,
): Promise<GameResponse> {
  const request = FriendsRequestSchema.safeParse(body);
  if (!request.success) return json(STATUS.invalid, { status: "invalid" });
  try {
    const reply = await answer(deps, seasonId, playerId, request.data);
    return json(STATUS.done, { status: "done", ...reply });
  } catch (error) {
    deps.log(error);
    return serverError();
  }
}

export function friendNewsPurge(now: number): Row {
  return {
    p_avant: new Date(now - FRIENDS.newsKeepDays * DAY_MS).toISOString(),
    p_limite: SEASON_CLOSING.purgeBatch,
  };
}
