import { createPlayer, drawQuests, starUpCost } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { HEROES } from "@o27/data";
import type * as React from "react";
import type { ReactElement, RefObject } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { takeChestsRequest } from "../game/chestsFocus";
import * as gestures from "../game/gestures";
import { mountLive } from "../game/liveHooks.fixture";
import { Dialog } from "./Dialog";
import { HeroPurseSheets as PurseSheets } from "./HeroPurseSheets";
import { HeroSheet } from "./HeroSheet";
import { HeroesView } from "./HeroesView";
import { HeroPurse, HeroPurseSheets } from "./OnDemandViews";
import { propsOf, walk } from "./heldHooks.fixture";
import { grown, rich } from "./heroGrowth.fixture";
import { usePurse } from "./usePurse";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const HERO = "heros-limule";
const LAST = HEROES.maxStars - 1;
const cost = starUpCost(HERO, grown(1, LAST));
if (cost === null) throw new Error("une étoile attendue");
const READY = rich(HERO, grown(1, LAST), cost.cells, cost.amber);
const DONE = rich(HERO, grown(1, HEROES.maxStars), 0, 0);
const RICHER = rich(HERO, grown(1, HEROES.maxStars), 0, 40);

function purse(first: PlayerState = READY) {
  const went: string[] = [];
  const onGo = (tab: string, rubric: string | null): void => {
    went.push(`${tab}/${String(rubric)}`);
  };
  const ways = {
    ...{ place: { tab: "cell", rubric: "slide" } as const, onGo },
    send: () => ({ ok: false, error: "locked" }) as const,
  };
  const live = mountLive((state: PlayerState) => usePurse(state, "fr", ways), first);
  const parts = () => live.tree() as ReturnType<typeof usePurse>;
  return {
    ...{ went, set: live.set },
    tongue: () => propsOf(parts().tongue, HeroPurse),
    sheets: () => propsOf(parts().sheets, HeroPurseSheets),
  };
}

const noted = vi.spyOn(gestures, "noteGesture");
beforeEach(() => {
  noted.mockReset().mockImplementation(() => undefined);
});
afterEach(() => {
  takeChestsRequest();
});

describe("le branchement de la languette", () => {
  it("la languette ouvre la liste et compte le geste heroPurse", () => {
    const { tongue, sheets } = purse();
    expect(sheets()).toBeNull();
    tongue()?.onOpen();
    expect(sheets()?.open).toBe("list");
    expect(noted.mock.calls).toEqual([["heroPurse"]]);
  });

  it("un héros remplace la liste, et fermer rend le jeu", () => {
    const { tongue, sheets } = purse();
    tongue()?.onOpen();
    sheets()?.onOpen(HERO);
    expect(sheets()?.open).toBe(HERO);
    sheets()?.onOpen(null);
    expect(sheets()).toBeNull();
  });

  it("les coffres ferment la fenêtre, puis ouvrent la page du Symbiosome", () => {
    const { tongue, sheets, went } = purse();
    tongue()?.onOpen();
    sheets()?.onChests();
    expect(sheets()).toBeNull();
    expect(went).toEqual(["cell/chests"]);
  });
});

describe("la fiche ouverte depuis la languette", () => {
  it("la dernière étoile payée avec tout l'ambre laisse la fiche ouverte, et rien ne la rouvre ensuite", () => {
    const { tongue, sheets, set } = purse();
    tongue()?.onOpen();
    sheets()?.onOpen(HERO);
    set(DONE);
    expect(tongue()).toBeNull();
    expect(sheets()?.open).toBe(HERO);
    sheets()?.onOpen(null);
    set(RICHER);
    expect(tongue()).not.toBeNull();
    expect(sheets()).toBeNull();
  });

  it("un état revenu sous le palier des étoiles la ferme pour de bon (F-03)", () => {
    const { tongue, sheets, set } = purse();
    tongue()?.onOpen();
    set({ ...READY, tier: 3 });
    expect(sheets()).toBeNull();
    set(READY);
    expect(sheets()).toBeNull();
  });

  it("elle donne à la fenêtre à qui rendre le focus (F-12)", () => {
    const button = {} as HTMLElement;
    vi.stubGlobal("document", {
      querySelector: (selector: string) => (selector === ".counter-button" ? button : null),
    });
    const nothing = (): void => undefined;
    const send = () => ({ ok: false, error: "locked" }) as const;
    const page = PurseSheets({
      ...{ state: READY, lang: "fr", open: HERO, send },
      ...{ onOpen: nothing, onChests: nothing },
    });
    const sheet = propsOf(page, HeroSheet);
    if (sheet === null) throw new Error("aucune fiche");
    const dialog = propsOf(mountLive(HeroSheet, sheet).tree(), Dialog);
    expect(dialog?.returnFocus?.()).toBe(button);
    vi.unstubAllGlobals();
  });
});

describe("depuis la languette, le chemin des coffres (G-38)", () => {
  const mounted: { readonly unmount: () => void }[] = [];
  afterEach(() => {
    for (const one of mounted.splice(0)) one.unmount();
  });

  type Box = ReactElement<{ className?: string; ref?: RefObject<unknown> }>;
  const fresh = createPlayer(7, 0, 1000);
  const state = { ...fresh, tier: 8, quests: drawQuests(fresh, 0) };

  function symbiosome(view: "chests" | "collection") {
    const scrolls: number[] = [];
    const place = (tree: unknown): void => {
      const box = (walk(tree) as Box[]).find((one) => one.props.className === "hero-chests-place");
      if (box?.props.ref) box.props.ref.current = { scrollIntoView: () => scrolls.push(1) };
    };
    const props = (shown: "chests" | "collection") => ({
      ...{ state, lang: "fr" as const, view: shown },
      send: () => ({ ok: false, error: "locked" }) as const,
      ...{ onScene: () => undefined, onView: () => undefined, isHeld: false },
    });
    const live = mountLive(HeroesView, props(view));
    mounted.push(live);
    let home: ReturnType<typeof mountLive> | null = null;
    const settle = (): void => {
      const found = (walk(live.tree()) as ReactElement<{ readonly onOpenHero?: unknown }>[]).find(
        (one) => one.props.onOpenHero !== undefined && "toChests" in one.props,
      );
      if (found === undefined) return;
      const page = found.type as (props: unknown) => unknown;
      if (home === null) home = mountLive(page, found.props as unknown, place);
      else home.set(found.props);
    };
    settle();
    return {
      scrolls: () => {
        settle();
        settle();
        return scrolls.length;
      },
      show: (shown: "chests" | "collection") => {
        live.set(props(shown));
      },
    };
  }

  const press = (one: ReturnType<typeof purse>): void => {
    one.tongue()?.onOpen();
    one.sheets()?.onChests();
  };

  it("depuis la languette, Ouvrir vos coffres descend jusqu'aux coffres, à chaque appui", () => {
    const one = purse();
    const page = symbiosome("chests");
    expect(page.scrolls()).toBe(0);
    for (const times of [1, 2]) {
      press(one);
      expect(page.scrolls()).toBe(times);
      expect(page.scrolls()).toBe(times);
    }
  });

  it("depuis un autre onglet ou la collection aussi : la demande attend la page", () => {
    press(purse());
    const late = symbiosome("chests");
    expect(late.scrolls()).toBe(1);
    for (const one of mounted.splice(0)) one.unmount();
    const page = symbiosome("collection");
    press(purse());
    page.show("chests");
    expect(page.scrolls()).toBe(1);
  });
});
