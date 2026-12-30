import { nearRivals } from "@o27/core";
import type { PlayerState, Rival } from "@o27/core";
import type { FriendsRequest } from "@o27/data";
import type * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fighter } from "./essences.fixture";
import { Friends } from "./friendDesk";
import type { FriendDesk } from "./friendDesk";
import { answersIn, mountLive } from "./liveHooks.fixture";
import { withHuman } from "./neighbours.fixture";
import { createPlayedLink } from "./playedLink";
import { useFriendRival } from "./useFriendRival";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("./liveHooks.fixture")).liveHooks({ ...real }) };
});

const held = Friends as unknown as { _currentValue: FriendDesk | null };
const noop = (): void => undefined;
const calm = fighter();
const [place] = nearRivals(calm);
if (place === undefined) throw new Error("un voisin attendu");
const met = withHuman(calm, place);
const slot = Number(met.rival.id.slice(2));

function stand(friendSlots: readonly number[] | null): readonly FriendsRequest[] {
  const asked: FriendsRequest[] = [];
  const friends = friendSlots?.map((one) => ({
    id: 4,
    name: "Ragophe",
    portrait: null,
    slot: one,
  }));
  const page = { code: "K7PM2Q", counted: 0, chests: 0, friends, news: [], requests: [], sent: [] };
  held._currentValue = {
    clock: () => 0,
    ask: (request) => {
      asked.push(request);
      return friends === undefined
        ? Promise.reject(new Error("coupure"))
        : Promise.resolve(Response.json(page));
    },
    store: {
      ...{ friendPageAsked: () => noop, friendRequestSeen: noop, getFriendRequests: () => 0 },
      ...{ getSeenRequests: () => new Set<number>(), getFriendChests: () => 0 },
    },
    link: createPlayedLink(),
  };
  return asked;
}
const watch = (state: PlayerState, rival: Rival | null) =>
  mountLive((props: { readonly rival: Rival | null }) => useFriendRival(state, props.rival), {
    rival,
  });

afterEach(() => {
  held._currentValue = null;
});

describe("ce rival est-il un ami ? (ADR 0256)", () => {
  it("la fiche d'un rival demande elle-même la page des amis", async () => {
    const asked = stand([slot]);
    const live = watch(met.state, met.rival);
    expect(live.tree()).toBeNull();
    await answersIn();
    expect(asked).toHaveLength(1);
    expect(live.tree()).toBe(true);
  });

  it("la page répond sans lui : ce n'est pas un ami ; en panne : on ne sait pas", async () => {
    stand([slot + 1]);
    const stranger = watch(met.state, met.rival);
    await answersIn();
    expect(stranger.tree()).toBe(false);
    stand(null);
    const lost = watch(met.state, met.rival);
    await answersIn();
    expect(lost.tree()).toBeNull();
  });

  it("rien à demander avant le palier, pour un Spécimen, sans rival ni bureau", async () => {
    const asked = stand([slot]);
    for (const [state, rival] of [
      [{ ...met.state, tier: 7 }, met.rival],
      [met.state, { ...met.rival, human: false }],
      [met.state, null],
    ] as const) {
      const live = watch(state, rival);
      await answersIn();
      expect(live.tree()).toBe(false);
    }
    expect(asked).toEqual([]);
    held._currentValue = null;
    expect(watch(met.state, met.rival).tree()).toBe(false);
  });
});
