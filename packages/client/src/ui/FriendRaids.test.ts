import { applyOrder, createPlayer, nearRivals, partyOf, rivalName } from "@o27/core";
import type { PlayerState, Report } from "@o27/core";
import { elementTier } from "@o27/data";
import type { RaidingFriendRead } from "@o27/data";
import type * as React from "react";
import { createElement } from "react";
import type { ComponentProps, FunctionComponent, ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { organismName } from "../game/organismName";
import { Raiding } from "../game/raiding";
import { countGesturesOn, pendingGestures } from "../game/gestures";
import { againChoice } from "../game/journal";
import { mountLive } from "../game/liveHooks.fixture";
import { NOW, allied, neighbour, withHuman } from "../game/neighbours.fixture";
import type { GameStore } from "../game/store";
import type { Lang } from "../game/text";
import type * as Tokens from "../game/tokens";
import { readTokens } from "../game/tokenSheet.fixture";
import { useReturnGate, useReturnNews } from "../game/useReturnNews";
import type { ReturnNews } from "../game/useReturnNews";
import { Dialog } from "./Dialog";
import { FriendRaidedSheet } from "./FriendRaidedSheet";
import { OnDemand } from "./OnDemand";
import { NoteHead } from "./NoteHead";
import { FriendRaidedSheet as LazyRaided, PlayerSheet } from "./OnDemandViews";
import { PlayerSheet as PlayerSheetNow } from "./PlayerSheet";
import { RaiderWarning } from "./RaiderWarning";
import { ReturnSummary } from "./ReturnSummary";
import { ReturnWindows } from "./ReturnWindows";
import { RivalSheet } from "./RivalSheet";
import { StoryNext } from "./StoryNext";
import { propsOf, walk } from "./heldHooks.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

vi.mock("../game/tokens", async (original) => ({
  ...(await original<typeof Tokens>()),
  tokenMs: (name: string) => readTokens().seconds(name) * 1000,
}));

const APPEAR = readTokens().seconds("--dur-appear") * 1000;
const nothing = (): void => undefined;
const FRIENDS_TIER = elementTier("friends");
const WARNING = 'data-testid="friend-raider"';
const FR =
  "Entre amis, piller toujours dans le même sens est de la triche. Laissez-lui sa revanche.";
const EN = "Between friends, always raiding one way is cheating. Leave them their revenge.";

const among = (raiding: readonly number[], inside: ReactElement): string =>
  renderToStaticMarkup(createElement(Raiding.Provider, { value: raiding }, inside));

describe("prévenir avant le pillage de trop (R-142g)", () => {
  const base = allied();
  const ready: PlayerState = {
    ...base,
    energy: 100,
    energyAt: base.now,
    firstHour: null,
    troops: partyOf({ hunter: 20 }),
  };
  const { state, rival } = withHuman(ready, neighbour(ready));
  const slot = Number(rival.id.slice(2));
  const sheet = (known: PlayerState, raiding: readonly number[], lang: Lang = "fr"): string =>
    among(
      raiding,
      createElement(RivalSheet, {
        ...{ state: known, rival, lang, onOrder: () => false, onClose: nothing },
      }),
    );

  it("la fiche d'envoi le dit, et l'attaque reste possible", () => {
    const html = sheet(state, [slot]);
    expect(html).toContain(WARNING);
    expect(html).toContain(`>${FR}</p>`);
    expect(sheet(state, [slot], "en")).toContain(`>${EN}</p>`);
    const button = /<button[^>]*data-testid="rival-raid"[^>]*>/.exec(html)?.[0] ?? "";
    expect(button).toBe(
      /<button[^>]*data-testid="rival-raid"[^>]*>/.exec(sheet(state, []))?.[0] ?? "absent",
    );
    expect(html.indexOf(WARNING)).toBeLessThan(html.indexOf('data-testid="rival-raid"'));
  });

  it("sans ami à prévenir, l'écran est celui d'avant ; un autre voisin non plus", () => {
    const before = renderToStaticMarkup(
      createElement(RivalSheet, {
        state,
        rival,
        lang: "fr",
        onOrder: () => false,
        onClose: nothing,
      }),
    );
    expect(sheet(state, [])).toBe(before);
    expect(sheet(state, [slot + 1])).toBe(before);
  });

  it("rien quand il n'y a pas d'attaque à choisir : déjà partie, ou impossible", () => {
    const order = { type: "sendRaid", rival: rival.id, party: partyOf({ hunter: 5 }) } as const;
    const sent = applyOrder(state, order, state.now);
    if (!sent.ok) throw new Error(sent.error);
    expect(sheet(sent.state, [slot])).not.toContain(WARNING);
    expect(sheet({ ...state, energy: 0, firstRaidDone: true }, [slot])).not.toContain(WARNING);
  });

  it("« Refaire » sous un rapport le dit aussi, seulement quand il est proposé", () => {
    const again = nearRivals(state)
      .map((one): Report => ({
        ...{ at: NOW - 1, kind: "raid", won: false, who: one.id, lost: 0, troops: 20 },
        ...{ sugar: 0, bricks: 0, proteins: 0 },
      }))
      .map((report) => withFight(report))
      .find((report) => againChoice(state, report, true)?.refusal === null);
    if (again === undefined) throw new Error("cible attendue");
    const place = Number(again.who.slice(2));
    const next = (known: PlayerState, raiding: readonly number[], onOrder?: () => boolean) =>
      among(
        raiding,
        createElement(StoryNext, {
          state: known,
          lang: "fr",
          report: again,
          onClose: nothing,
          onOrder,
        }),
      );
    const html = next(state, [place], () => true);
    expect(html).toContain(WARNING);
    expect(html.indexOf(WARNING)).toBeLessThan(html.indexOf('data-testid="journal-again"'));
    expect(next(state, [], () => true)).not.toContain(WARNING);
    expect(next(state, [place])).not.toContain(WARNING);
    expect(next({ ...state, energy: 0, firstRaidDone: true }, [place], () => true)).not.toContain(
      WARNING,
    );
  });

  it("rien avant le palier des amis, ni pour qui n'est pas une place (F-03)", () => {
    const told = (tier: number, rivalId: string): string =>
      among([7], createElement(RaiderWarning, { tier, rival: rivalId, lang: "fr" }));
    expect(told(FRIENDS_TIER, "o:7")).toContain(WARNING);
    expect(told(FRIENDS_TIER - 1, "o:7")).toBe("");
    expect(told(FRIENDS_TIER, "p:7")).toBe("");
  });

  it("se compte une fois par affichage, jamais quand elle ne se montre pas (C-17)", () => {
    const shelf = memory();
    countGesturesOn(shelf);
    const held = Raiding as unknown as { _currentValue: readonly number[] };
    try {
      held._currentValue = [7];
      const asked = { tier: FRIENDS_TIER, rival: "o:7", lang: "fr" as Lang };
      const shown = mountLive(RaiderWarning, asked);
      shown.set({ ...asked });
      shown.set({ ...asked, lang: "en" });
      expect(pendingGestures(shelf)).toEqual({ friendRaiderWarned: 1 });
      mountLive(RaiderWarning, asked);
      expect(pendingGestures(shelf)).toEqual({ friendRaiderWarned: 2 });
      mountLive(RaiderWarning, { ...asked, rival: "o:8" });
      expect(pendingGestures(shelf)).toEqual({ friendRaiderWarned: 2 });
    } finally {
      held._currentValue = [];
      countGesturesOn(null);
    }
  });
});

function withFight(report: Report): Report {
  const camp = { lines: [], total: 1, lossPercent: 0 };
  return {
    ...report,
    battle: {
      ...{ mine: "attacker", attackerWon: false, kind: null },
      attacker: {
        ...camp,
        troops: [{ troop: "hunter", count: 20, each: 20, strong: false, lost: 0 }],
      },
      defender: { ...camp, troops: [] },
    },
  };
}

function memory() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
}

describe("la fenêtre de l'ami pillé (R-142g)", () => {
  const draw = (name: string | null, lang: Lang = "fr"): string =>
    renderToStaticMarkup(
      createElement(FriendRaidedSheet, { lang, name, onOpen: nothing, onClose: nothing }),
    );

  const said = (html: string): string | undefined => /<p id="[^"]+">(.*?)<\/p>/.exec(html)?.[1];

  it("nomme l'ami, dit ce qui se passe, ne conseille que de finir l'amitié, et n'a qu'un bouton", () => {
    const html = draw("Vorticella");
    expect(said(html)).toBe(
      "Vorticella vous pille toujours dans le même sens. Entre amis, c’est de la triche, pour les deux. Pour ne rien risquer, ne soyez plus amis.",
    );
    expect(html).toMatch(/data-testid="friend-raided-open"[^>]*>Voir sa fiche</);
    expect(html.match(/class="button/g)).toHaveLength(1);
    expect(said(draw("Vorticella", "en"))).toBe(
      "Vorticella keeps raiding you, always one way. Between friends, that is cheating, for both. To take no risk, stop being friends.",
    );
  });

  function exits() {
    vi.useFakeTimers();
    const heard: string[] = [];
    const window = mountLive(FriendRaidedSheet, {
      ...{ lang: "fr" as const, name: "Ala" },
      onOpen: () => heard.push("fiche"),
      onClose: () => heard.push("fermée"),
    });
    const dialog = propsOf(window.tree(), Dialog);
    if (typeof dialog?.children !== "function") throw new Error("fenêtre attendue");
    const inside = dialog.children("titre", "texte");
    const button = walk(inside).find(({ type }) => type === "button");
    return {
      heard,
      veil: () => dialog.close?.onClose(),
      cross: () => propsOf(inside, NoteHead)?.onClose(),
      sheet: () => (button?.props as ComponentProps<"button">).onClick?.({} as never),
    };
  }
  afterEach(() => {
    vi.useRealTimers();
  });

  it("croix, voile, Échap et Voir sa fiche appellent chacun leur sortie", () => {
    const { heard, veil, cross, sheet } = exits();
    vi.advanceTimersByTime(APPEAR);
    veil();
    expect(heard).toEqual(["fermée"]);
    cross();
    expect(heard).toEqual(["fermée", "fermée"]);
    sheet();
    expect(heard).toEqual(["fermée", "fermée", "fiche"]);
  });

  it("un toucher sur une fenêtre à peine ouverte ne la ferme pas", () => {
    const { heard, veil, cross, sheet } = exits();
    for (const wait of [0, APPEAR - 1]) {
      vi.advanceTimersByTime(wait);
      for (const leave of [veil, cross, sheet]) leave();
      expect(heard).toEqual([]);
    }
  });

  it("sans nom, « Un ami » ; jamais un trou", () => {
    expect(draw(null)).toContain("Un ami vous pille toujours dans le même sens.");
    expect(draw(null, "en")).toContain("A friend keeps raiding you");
    for (const html of [draw(null), draw(null, "en")]) expect(html).not.toMatch(/null|[{}]/);
  });

  it("se ferme par la croix et par le voile, et se lit à l'ouverture (F-11, F-12)", () => {
    const html = draw("Ala");
    expect(html).toContain('data-testid="glyph-close"');
    expect(html).toContain('data-testid="dialog-backdrop"');
    const described = /aria-describedby="([^"]+)"/.exec(html)?.[1] ?? "absent";
    expect(html).toContain(`<p id="${described}">Ala`);
  });
});

describe("la fenêtre attend son tour (G-18), et chaque sortie prévient le serveur", () => {
  let busy = false;
  beforeEach(() => {
    busy = false;
    vi.stubGlobal("document", { querySelector: () => (busy ? {} : null), body: {} });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const state = { ...createPlayer(7, NOW, NOW, { worldSeed: 27, slot: 4 }), tier: FRIENDS_TIER };
  const ala = { id: 4, name: "Ala", slot: 7 };
  const bo = { id: 9, name: null, slot: 8 };

  function screen(raiders: readonly RaidingFriendRead[], tier = FRIENDS_TIER) {
    const listeners = new Set<() => void>();
    const closed: string[] = [];
    let waiting = raiders;
    let summary: unknown = null;
    const tell = (): void => {
      for (const listener of listeners) listener();
    };
    const store = {
      subscribe: (listener: () => void) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
      onEvents: () => nothing,
      getFreshSince: () => 0,
      awaitsFirstVisit: () => false,
      getAbsence: () => summary,
      dismissAbsence: () => {
        summary = null;
        tell();
      },
      getRaider: () => waiting[0] ?? null,
      closeRaider: (id: number, understood: boolean) => {
        closed.push(`${String(id)} ${String(understood)}`);
        waiting = waiting.filter((one) => one.id !== id);
        tell();
      },
    } as unknown as GameStore;
    let news: ReturnNews | null = null;
    const app = mountLive<number>((now) => {
      news = useReturnNews(store, { ...state, tier });
      useReturnGate(news, false, now);
      return null;
    }, 0);
    const step = { n: 0 };
    const read = (): ReturnNews => {
      app.tree();
      if (news === null) throw new Error("rien de rendu");
      return news;
    };
    const windows = mountLive(ReturnWindows, {
      ...{ news: read(), state, lang: "fr" as const, onBattle: nothing },
    });
    return {
      closed,
      heard: (raiders: readonly RaidingFriendRead[]) => {
        waiting = raiders;
        tell();
      },
      absent: () => {
        summary = { since: 0 };
        tell();
      },
      read,
      tick() {
        app.set((step.n += 1));
        const latest = read();
        windows.set({ news: latest, state, lang: "fr", onBattle: nothing });
        return windows.tree();
      },
    };
  }

  const raided = (tree: unknown) => propsOf(tree, LazyRaided);

  it("rien ne s'ouvre par-dessus une autre fenêtre, celle d'une sanction par exemple", () => {
    busy = true;
    const t = screen([ala]);
    expect(raided(t.tick())).toBeNull();
    expect(t.read()).toMatchObject({ pending: true, shown: false });
    busy = false;
    expect(raided(t.tick())?.name).toBe("Ala");
    expect(t.read().shown).toBe(true);
  });

  it("le bilan du retour passe avant elle", () => {
    busy = true;
    const t = screen([ala]);
    t.absent();
    t.tick();
    busy = false;
    const summary = propsOf(t.tick(), ReturnSummary);
    expect(summary).not.toBeNull();
    expect(t.closed).toEqual([]);
    summary?.onContinue();
    expect(raided(t.tick())?.name).toBe("Ala");
  });

  it("fermée, elle le dit au serveur ; l'ami suivant vient ensuite, seul", () => {
    const t = screen([ala, bo]);
    raided(t.tick())?.onClose();
    expect(t.closed).toEqual(["4 true"]);
    expect(raided(t.tick())?.name).toBeNull();
    raided(t.tick())?.onClose();
    expect(t.closed).toEqual(["4 true", "9 true"]);
    expect(raided(t.tick())).toBeNull();
    expect(t.read().pending).toBe(false);
  });

  it("retirée par une visite, elle attend de nouveau son tour", () => {
    const t = screen([ala]);
    expect(raided(t.tick())?.name).toBe("Ala");
    t.heard([]);
    expect(raided(t.tick())).toBeNull();
    busy = true;
    t.heard([bo]);
    expect(raided(t.tick())).toBeNull();
    expect(t.read()).toMatchObject({ pending: true, shown: false });
    t.absent();
    busy = false;
    const tree = t.tick();
    expect(raided(tree)).toBeNull();
    propsOf(tree, ReturnSummary)?.onContinue();
    expect(raided(t.tick())?.name).toBeNull();
    expect(t.closed).toEqual([]);
  });

  it("remplacée par un autre ami dans la même visite, elle repasse par la file", () => {
    const t = screen([ala, bo]);
    expect(raided(t.tick())?.name).toBe("Ala");
    t.heard([bo]);
    t.absent();
    const tree = t.tick();
    expect(raided(tree)).toBeNull();
    const summary = propsOf(tree, ReturnSummary);
    expect(summary).not.toBeNull();
    summary?.onContinue();
    expect(raided(t.tick())?.name).toBeNull();
    expect(t.closed).toEqual([]);
    busy = true;
    t.heard([ala]);
    expect(raided(t.tick())).toBeNull();
    expect(t.read()).toMatchObject({ pending: true, shown: false });
  });

  it("« Voir sa fiche » la ferme, le dit au serveur, et ouvre la fiche de cet ami à sa place", () => {
    const t = screen([ala, bo]);
    raided(t.tick())?.onOpen();
    busy = true;
    expect(t.closed).toEqual(["4 true"]);
    const tree = t.tick();
    expect(raided(tree)).toBeNull();
    const sheet = propsOf(tree, PlayerSheet);
    expect(sheet?.slot).toBe(7);
    expect(sheet?.friend?.id).toBe(4);
    sheet?.onClose();
    busy = false;
    expect(propsOf(t.tick(), PlayerSheet)).toBeNull();
    expect(raided(t.tick())?.name).toBeNull();
  });

  type Lazy<P> = ReactElement<P, FunctionComponent<P>>;
  const opened = (friend: RaidingFriendRead): Lazy<ComponentProps<typeof PlayerSheet>> => {
    const t = screen([friend]);
    raided(t.tick())?.onOpen();
    return t.tick() as Lazy<ComponentProps<typeof PlayerSheet>>;
  };

  it("« Voir sa fiche » : l'attente de la fiche se voit et se ferme (F-05)", () => {
    const tree = opened(ala);
    const lazy = tree.type(tree.props) as ReactElement<ComponentProps<typeof OnDemand>>;
    const part = {
      read: () => ({ status: "waiting" }),
      subscribe: () => nothing,
      start: () => Promise.resolve(),
    } as unknown as ComponentProps<typeof OnDemand>["part"];
    const closed = vi.fn();
    vi.stubGlobal("window", { addEventListener: nothing, removeEventListener: nothing });
    const wait = mountLive(OnDemand, { ...lazy.props, part, onDismiss: closed });
    const dialog = propsOf(wait.tree(), Dialog);
    expect(dialog?.testId).toBe("on-demand-wait");
    expect(renderToStaticMarkup(wait.tree() as ReactElement)).toContain(
      'data-testid="glyph-close"',
    );
    dialog?.close?.onClose();
    expect(closed).toHaveBeenCalledOnce();
    expect(lazy.props.onDismiss).toBe(tree.props.onClose);
  });

  it("sans vitrine, la fiche garde le nom de la fenêtre", () => {
    const drawn = (friend: RaidingFriendRead, known: PlayerState = state): string =>
      renderToStaticMarkup(
        createElement(PlayerSheetNow, { ...opened(friend).props, state: known }),
      );
    const alone = { ...state, tier: 12 };
    expect(rivalName(alone, "o:7")).toEqual({ specimen: 8 });
    for (const [friend, name] of [
      [ala, "Ala"],
      [{ ...ala, name: null }, "Un ami"],
    ] as const) {
      const html = drawn(friend, alone);
      expect(html).toContain(`>${name}</h2>`);
      expect(html).not.toMatch(/player-(robot|zone|banner|map)|role="img"/);
      expect(html).not.toContain(organismName("fr", rivalName(alone, "o:7")));
    }
    const { state: crowded, rival } = withHuman(allied(), neighbour(allied()));
    const seen = { ...ala, slot: Number(rival.id.slice(2)) };
    expect(drawn(seen, crowded)).toContain(
      `>${organismName("fr", rivalName(crowded, rival.id))}</h2>`,
    );
    expect(drawn(seen, crowded)).not.toContain("player-robot");
  });

  it("si elle n'a pas pu venir, la fermer ne dit rien au serveur (F-05)", () => {
    const t = screen([ala]);
    const tree = t.tick() as ReactElement<
      ComponentProps<typeof LazyRaided>,
      FunctionComponent<ComponentProps<typeof LazyRaided>>
    >;
    const lazy = tree.type(tree.props) as ReactElement<ComponentProps<typeof OnDemand>>;
    expect(lazy.props.sheet).toBe(true);
    lazy.props.onDismiss?.();
    expect(t.closed).toEqual(["4 false"]);
    expect(raided(t.tick())).toBeNull();
  });

  it("rien avant le palier des amis (F-03)", () => {
    const t = screen([ala], FRIENDS_TIER - 1);
    expect(raided(t.tick())).toBeNull();
    expect(t.read().pending).toBe(false);
  });
});
