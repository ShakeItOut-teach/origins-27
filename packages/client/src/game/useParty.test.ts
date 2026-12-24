import { partyOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { countGesturesOn, pendingGestures } from "./gestures";
import { mountLive } from "./liveHooks.fixture";
import { thirdOf } from "./partyChoice";
import { PARTY_MEMORY_KEY, readPartyMemory } from "./partyMemory";
import { troopPlayer } from "./sorties.fixture";
import { huntFight, justEnough } from "./targetForecast";
import type { Fight } from "./targetForecast";
import { useParty } from "./useParty";
import type { PartyPick } from "./useParty";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("./liveHooks.fixture")).liveHooks({ ...real }) };
});

function shelf(start: Record<string, string> = {}) {
  const data = new Map(Object.entries(start));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
}

const ARMY = partyOf({ hunter: 36, swift: 12, toxic: 9 });
let store = shelf();

function open(more: { readonly last?: object; readonly fight?: Fight } = {}) {
  if (more.last !== undefined) store.setItem(PARTY_MEMORY_KEY, JSON.stringify({ prey: more.last }));
  let pick = null as unknown as PartyPick;
  const against = { memory: "prey", ...(more.fight && { fight: more.fight }) } as const;
  const live = mountLive<PlayerState>(
    (state) => {
      pick = useParty(state, against);
    },
    troopPlayer({ troops: ARMY }),
  );
  return {
    live,
    now: () => {
      live.tree();
      return pick;
    },
  };
}

beforeEach(() => {
  store = shelf();
  vi.stubGlobal("window", { localStorage: store });
  countGesturesOn(store);
});
afterEach(() => {
  countGesturesOn(null);
  vi.unstubAllGlobals();
});

describe("le groupe qu'on envoie", () => {
  it("la première fois, tout le monde part", () => {
    const { now } = open();
    expect(now().party).toEqual(ARMY);
    expect(now().count).toBe(57);
    expect(now().mark).toBe("all");
  });

  it("un toucher sur « 1/3 » ou « Juste assez », puis un réglage à la main", () => {
    const fight = huntFight(troopPlayer(), "soft", 20);
    const { now } = open({ fight });
    now().choose("third");
    expect(now().party).toEqual(thirdOf(ARMY));
    expect(now().mark).toBe("third");
    now().choose("just");
    expect(now().party).toEqual(justEnough(fight, ARMY));
    expect(now().mark).toBe("just");
    now().choose("all");
    now().set("hunter", 24, "slid");
    expect(now().party).toEqual({ ...ARMY, hunter: 24 });
    expect(now().mark).toBeNull();
  });

  it("sans combat, « Juste assez » n'a pas de groupe", () => {
    expect(open().now().best).toBeNull();
  });
});

describe("le dernier groupe, proposé de nouveau", () => {
  it("il s'ouvre réglé, et part retenu et compté s'il n'est pas retouché", () => {
    const { now } = open({ last: { hunter: 20 } });
    expect(now().party).toEqual(partyOf({ hunter: 20 }));
    expect(now().mark).toBeNull();
    expect(now().sent(true)).toBe(true);
    expect(pendingGestures(store)).toEqual({ troopKept: 1 });
    expect(readPartyMemory(store, "prey")).toEqual(partyOf({ hunter: 20 }));
  });

  it("un envoi refusé ne retient rien et ne compte rien", () => {
    const { now } = open();
    now().set("hunter", 3, "typed");
    expect(now().sent(false)).toBe(false);
    expect(pendingGestures(store)).toEqual({});
    expect(readPartyMemory(store, "prey")).toBeNull();
  });
});

describe("ce que l'on compte au départ (C-17)", () => {
  const counted = (act: (pick: PartyPick) => void): object => {
    const { now } = open();
    act(now());
    now().sent(true);
    return pendingGestures(store);
  };

  it.each([
    [
      "Tout",
      (pick: PartyPick) => {
        pick.choose("all");
      },
      { partyAll: 1 },
    ],
    [
      "1/3",
      (pick: PartyPick) => {
        pick.choose("third");
      },
      { partyThird: 1 },
    ],
    [
      "le curseur",
      (pick: PartyPick) => {
        pick.set("hunter", 5, "slid");
      },
      { partySlid: 1 },
    ],
    [
      "un nombre écrit",
      (pick: PartyPick) => {
        pick.set("hunter", 5, "typed");
      },
      { partyTyped: 1 },
    ],
    [
      "ajouter ce qui manque",
      (pick: PartyPick) => {
        pick.set("hunter", 5, "added");
      },
      {},
    ],
    ["rien touché", () => undefined, {}],
  ])("%s", (_, act, gestures) => {
    expect(counted(act)).toEqual(gestures);
  });
});

describe("faire défiler la liste en posant le doigt sur un curseur", () => {
  it("rend le groupe d'avant, son bouton marqué et son geste", () => {
    const { now } = open();
    now().choose("third");
    now().set("hunter", 30, "slid");
    now().set("hunter", 12, "undone");
    expect(now().party).toEqual(thirdOf(ARMY));
    expect(now().mark).toBe("third");
    now().sent(true);
    expect(pendingGestures(store)).toEqual({ partyThird: 1 });
  });

  it("après un vrai réglage au curseur, garde ce réglage", () => {
    const { now } = open();
    now().set("swift", 5, "slid");
    now().set("hunter", 30, "slid");
    now().set("hunter", 36, "undone");
    expect(now().party).toEqual({ ...ARMY, swift: 5 });
    expect(now().mark).toBeNull();
  });
});
