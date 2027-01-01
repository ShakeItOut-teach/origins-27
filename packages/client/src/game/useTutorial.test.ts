import { MICRO, applyOrder, createPlayer, nearRivals, partyOf, tutorialLoot } from "@o27/core";
import type { GameEvent, PlayerState } from "@o27/core";
import { CARDLESS_TUTORIALS, TUTORIALS } from "@o27/data";
import type { Order, TutorialId } from "@o27/data";
import type * as React from "react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mountLive } from "./liveHooks.fixture";
import { TUTORIALS_KEY, TUTORIAL_BREATH_MS } from "./tutorial";
import { fillText, translate } from "./text";
import type { Place } from "./tabs";
import type { Lang } from "./text";
import { openSession } from "./tutorialRun";
import type { Band } from "./tutorialRun";
import { OFF_LOOKS } from "./tutorialAside";
import { ALSO, FRAME } from "./tutorialFrame";
import { MARK_SELECTORS } from "./tutorialMarks";
import { useTutorial } from "./useTutorial";
import type { TutorialInput, TutorialView } from "./useTutorial";
import { TutorialBand, TutorialLayer } from "../ui/TutorialLayer";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("./liveHooks.fixture")).liveHooks({ ...real }) };
});

/**
 * Les tutos à l'écran : le hook lit la mémoire de l'appareil au premier rendu, sans rien
 * commencer avant que l'écran soit là ; la couche affiche le bandeau et « À savoir » ; le cadre est posé sur l'élément lui-même
 * (ADR 0092).
 */
function shelf(saved: string | null): Pick<Storage, "getItem" | "setItem"> {
  const data = new Map<string, string>();
  if (saved !== null) data.set(TUTORIALS_KEY, saved);
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
}

const input: TutorialInput = {
  state: createPlayer(7, 0, 1000),
  store: {
    send: () => ({ ok: false, error: "locked" }),
    isReady: () => true,
    onEvents: () => () => undefined,
  },
  here: { tab: "cell", rubric: null },
  tabs: { tier: 0, inAlliance: false },
  free: true,
  announcing: false,
};

function seen(saved: string | null): TutorialView | null {
  vi.stubGlobal("window", { localStorage: shelf(saved), innerWidth: 375 });
  let view: TutorialView | null = null;
  const Probe = () => {
    view = useTutorial(input);
    return null;
  };
  renderToStaticMarkup(createElement(Probe));
  return view;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

const t = (key: Parameters<typeof translate>[1]) => translate("fr", key, true);

describe("le hook des tutos", () => {
  it("au premier rendu : la mémoire de l'appareil, rien de commencé, ni bandeau ni anneau", () => {
    const view = seen(JSON.stringify({ done: ["Nucleus"], skipped: ["Build"] }));
    expect(view?.session.memory.done.has("Nucleus")).toBe(true);
    expect(view?.session.memory.skipped.has("Build")).toBe(true);
    expect(view?.session.running).toBeNull();
    expect(view?.band).toBeNull();
    expect(view?.ring).toBeNull();
  });

  it("une mémoire abîmée ne casse rien", () => {
    expect(seen("{pas du json")?.session.running).toBeNull();
  });
});

describe("une fenêtre à la fois : les tutos et le petit menu du noyau (G-18)", () => {
  class Spot {
    getClientRects(): readonly unknown[] {
      return [{}];
    }
    getBoundingClientRect() {
      return { top: 100, left: 100, right: 140, bottom: 140, width: 40, height: 40 };
    }
    closest(): null {
      return null;
    }
    scrollIntoView(): void {
      return;
    }
    hasAttribute(): boolean {
      return false;
    }
    setAttribute(): void {
      return;
    }
    removeAttribute(): void {
      return;
    }
  }

  function screen(menu: { open: boolean }, saved: string | null = null) {
    const listening = new Map<string, (event: unknown) => void>();
    const kept = shelf(saved);
    vi.stubGlobal("Element", Spot);
    vi.stubGlobal("getComputedStyle", () => ({ position: "relative" }));
    vi.stubGlobal("window", {
      localStorage: kept,
      innerWidth: 375,
      innerHeight: 667,
      setInterval: () => 0,
      clearInterval: () => undefined,
    });
    vi.stubGlobal("document", {
      addEventListener: (name: string, run: (event: unknown) => void) => listening.set(name, run),
      removeEventListener: (name: string) => listening.delete(name),
      querySelector: (selector: string) =>
        menu.open && selector.includes('[role="menu"]') ? new Spot() : null,
      querySelectorAll: (selector: string) => (selector.includes("tab-") ? [] : [new Spot()]),
    });
    return (name: string) => listening.get(name)?.({ target: new Spot() });
  }

  it("le petit menu ouvert : aucun tuto ne commence, « À savoir » attend", () => {
    const menu = { open: true };
    screen(menu);
    const live = mountLive(useTutorial, input);
    const running = () => (live.tree() as TutorialView).session.running;
    expect(running()).toBeNull();
    menu.open = false;
    live.set({ ...input });
    expect(running()).not.toBeNull();
    live.unmount();
  });

  it("un bouton éteint : le tuto lâche prise au lieu de ramener dessus en boucle", () => {
    class Off extends Spot {
      readonly disabled = true;
    }
    screen({ open: false });
    const looks: (() => void)[] = [];
    Object.assign(window, { setInterval: (run: () => void) => looks.push(run) });
    Object.assign(document, { querySelectorAll: () => [new Off()] });
    const live = mountLive(useTutorial, input);
    const running = () => (live.tree() as TutorialView).session.running;
    const before = running()?.id;
    expect(before).toBeDefined();
    const look = looks.at(-1);
    for (let n = 0; n < OFF_LOOKS; n += 1) look?.();
    live.set({ ...input });
    expect(running()?.id).not.toBe(before);
    live.unmount();
  });

  it("« Non merci » : plus aucun tuto, même relancé, et la partie garde ses coffres (ADR 0235)", () => {
    screen({ open: false });
    const send = vi.fn(input.store.send);
    const props = { ...input, store: { ...input.store, send } };
    const live = mountLive(useTutorial, props);
    const view = () => live.tree() as TutorialView;
    expect(view().session.running?.id).toBe("Build");
    view().refuseAll();
    const later = { ...input.state, tier: 12, now: 600_000 };
    live.set({ ...props, state: later });
    expect(view().session.running).toBeNull();
    expect(view().session.know).toBeNull();
    expect(view().band).toBeNull();
    expect(view().ring).toBeNull();
    expect(send).not.toHaveBeenCalled();
    expect(later.heroes.arrival).toBeGreaterThan(0);
    live.unmount();
    const again = mountLive(useTutorial, { ...props, state: later });
    expect((again.tree() as TutorialView).session.running).toBeNull();
    (again.tree() as TutorialView).start("Build");
    expect((again.tree() as TutorialView).session.running?.id).toBe("Build");
    again.unmount();
  });

  const levels = { nursery: 4, reticulum: 4, symbiosome: 4, ribosome: 4 };

  function begins(organelles: Partial<PlayerState["organelles"]>, proteins = 50) {
    const done = TUTORIALS.map(({ id }) => id).filter((id) => id !== "RankTwo" && id !== "Ocean");
    const saved = JSON.stringify({ done, skipped: [], season: 0 });
    const base = createPlayer(7, 0, 100_000);
    screen({ open: false }, saved);
    const state = {
      ...base,
      tier: 6,
      organelles: { ...base.organelles, ...organelles },
      resources: { sugar: 200 * MICRO, bricks: 200 * MICRO, proteins: proteins * MICRO },
    };
    const props = { ...input, state, tabs: { tier: 6, inAlliance: false } };
    const live = mountLive(useTutorial, props);
    live.set({ ...props, state: { ...state, now: state.now + 60_000 } });
    const id = (live.tree() as TutorialView).session.running?.id;
    live.unmount();
    return id;
  }

  it("le tuto du niveau 2 laisse passer les suivants tant qu'un organite est en retard (ADR 0200)", () => {
    expect(begins({ ...levels, reticulum: 3 })).toBe("Ocean");
    expect(begins(levels)).toBe("RankTwo");
  });

  it("les organites au niveau mais les protéines trop basses : le tuto du niveau 2 laisse passer celui de l'océan", () => {
    expect(begins(levels, 49)).toBe("Ocean");
  });

  it("le niveau 2 acquis avant son tuto : le tuto est fait et sa récompense demandée, sans attendre les organites du niveau 3", () => {
    const done = TUTORIALS.map(({ id }) => id).filter((id) => id !== "RankTwo");
    screen({ open: false }, JSON.stringify({ done, skipped: [], season: 0 }));
    const base = createPlayer(7, 0, 100_000);
    const organelles = { ...base.organelles, ...levels };
    let state: PlayerState = { ...base, tier: 6, troopRank: 2, organelles };
    const claimed: string[] = [];
    const send = (order: Order) => {
      const result = applyOrder(state, order, state.now);
      if (order.type === "claimTutorial") claimed.push(order.tutorial);
      if (result.ok) state = result.state;
      return result;
    };
    const props = (now: number): TutorialInput => {
      state = { ...state, now };
      return {
        ...input,
        state,
        store: { ...input.store, send },
        tabs: { tier: 6, inAlliance: false },
      };
    };
    const live = mountLive(useTutorial, props(100_000));
    live.set(props(160_000));
    live.set(props(170_000));
    expect((live.tree() as TutorialView).session.memory.done.has("RankTwo")).toBe(true);
    expect(claimed).toEqual(["RankTwo"]);
    live.unmount();
  });

  it("le toucher qui ferme le menu, ou qui y choisit une entrée, laisse « À savoir » ; le suivant le ferme", () => {
    const menu = { open: false };
    const before = {
      done: ["Build", "Bricks", "Nucleus", "BuildQueue", "Divide", "Expedition"],
    };
    const touch = screen(menu, JSON.stringify({ ...before, skipped: [] }));
    const heroes = { ...input.state.heroes, arrival: 0 };
    const live = mountLive(useTutorial, {
      ...input,
      state: { ...input.state, tier: 4, heroes },
      tabs: { tier: 4, inAlliance: false },
    });
    const know = () => (live.tree() as TutorialView).session.know?.id;
    expect(know()).toBe("Heroes");
    menu.open = true;
    touch("pointerdown");
    menu.open = false;
    touch("click");
    expect(know()).toBe("Heroes");
    menu.open = true;
    touch("pointerdown");
    touch("click");
    expect(know()).toBe("Heroes");
    menu.open = false;
    touch("pointerdown");
    touch("click");
    expect(know()).not.toBe("Heroes");
    live.unmount();
  });

  function owing(id: TutorialId, menu: { open: boolean }) {
    const done = TUTORIALS.map((tutorial) => tutorial.id);
    screen(menu, JSON.stringify({ done, skipped: [], season: 0, owed: [id] }));
    const claimed: string[] = [];
    let heard: (events: readonly GameEvent[]) => void = () => undefined;
    let state: PlayerState = { ...createPlayer(7, 0, 1000), tier: 6 };
    const send = (order: Order) => {
      const result = applyOrder(state, order, state.now);
      if (order.type === "claimTutorial") claimed.push(order.tutorial);
      if (result.ok) state = result.state;
      return result;
    };
    const onEvents: TutorialInput["store"]["onEvents"] = (listen) => {
      heard = listen;
      return () => undefined;
    };
    const at = (now: number, here = input.here): TutorialInput => {
      state = { ...state, now };
      return { ...input, here, state, store: { ...input.store, send, onEvents } };
    };
    let drawn = 0;
    const live = mountLive((props: TutorialInput) => {
      drawn += 1;
      return useTutorial(props);
    }, at(1000));
    const now = () => live.tree() as TutorialView;
    return {
      claimed,
      now,
      drawn: () => drawn,
      happen: (events: readonly GameEvent[]) => {
        heard(events);
      },
      view: (time: number, here?: Place) => {
        live.set(at(time, here));
        return now();
      },
      unmount: live.unmount,
    };
  }

  function attacking() {
    class Row extends Spot {
      readonly marks = new Set<string>();
      override setAttribute(name?: string): void {
        this.marks.add(name ?? "");
      }
      override removeAttribute(name?: string): void {
        this.marks.delete(name ?? "");
      }
    }
    const done = TUTORIALS.map(({ id }) => id).filter((id) => id !== "Attack");
    screen({ open: false }, JSON.stringify({ done, skipped: [], season: 0 }));
    const rows = [new Row(), new Row(), new Row()];
    let listed = rows;
    let covered = false;
    const timers: (() => void)[] = [];
    window.setInterval = ((run: () => void) => timers.push(run)) as typeof window.setInterval;
    Object.assign(document, {
      querySelector: (selector: string) => (covered && selector === ".veil" ? new Spot() : null),
      querySelectorAll: (selector: string) =>
        selector === MARK_SELECTORS.rival ? listed : selector.includes("tab-") ? [] : [new Spot()],
    });
    const claimed: string[] = [];
    let heard: (events: readonly GameEvent[]) => void = () => undefined;
    const born = createPlayer(7, 0, 100_000, { worldSeed: 27, slot: 4 });
    let state: PlayerState = { ...born, tier: 6, energy: 0, troops: partyOf({ hunter: 9 }) };
    const send = (order: Order) => {
      const result = applyOrder(state, order, state.now);
      if (order.type === "claimTutorial") claimed.push(order.tutorial);
      if (result.ok) state = result.state;
      return result;
    };
    const onEvents: TutorialInput["store"]["onEvents"] = (listen) => {
      heard = listen;
      return () => undefined;
    };
    const at = (now: number): TutorialInput => {
      state = { ...state, now };
      return {
        ...input,
        state,
        here: { tab: "stories", rubric: "rivals" },
        tabs: { tier: 6, inAlliance: false },
        store: { ...input.store, send, onEvents },
      };
    };
    const live = mountLive(useTutorial, at(100_000));
    return {
      claimed,
      now: () => live.tree() as TutorialView,
      marks: () => rows.map(({ marks }) => [...marks]),
      view: (time: number) => {
        live.set(at(time));
        return live.tree() as TutorialView;
      },
      show: (next: { readonly rows?: number; readonly covered?: boolean }) => {
        listed = rows.slice(0, next.rows ?? rows.length);
        covered = next.covered ?? false;
        for (const run of timers) run();
      },
      attack: (index: number) => {
        const rival = nearRivals(state).filter((one) => !one.human)[index];
        if (rival === undefined) throw new Error("rival attendu");
        const party = partyOf({ hunter: 5 });
        const result = send({ type: "sendRaid", rival: rival.id, party });
        if (!result.ok) throw new Error(result.error);
        heard(result.events);
      },
      unmount: live.unmount,
    };
  }

  it("« Attaquer » montre tous les rivaux attaquables : le guide au premier, un cadre à chacun", () => {
    const { view, now, marks, show, unmount } = attacking();
    expect(view(160_000).session.running?.id).toBe("Attack");
    show({});
    expect(marks()).toEqual([[FRAME], [ALSO], [ALSO]]);
    show({ rows: 2 });
    expect(marks()).toEqual([[FRAME], [ALSO], []]);
    show({ covered: true });
    expect(marks()).toEqual([[], [], []]);
    show({});
    const { skip: leave } = now();
    leave();
    unmount();
    expect(marks()).toEqual([[], [], []]);
  });

  it("« Attaquer » : un autre rival que celui du guide, sans énergie, le finit et montre son cadeau", () => {
    const { view, now, attack, claimed, unmount } = attacking();
    expect(view(160_000).session.running?.id).toBe("Attack");
    attack(3);
    expect(now().session.running).toBeNull();
    expect(now().session.memory.done.has("Attack")).toBe(true);
    expect(now().reward).toEqual({ id: "Attack", loot: tutorialLoot("Attack") });
    expect(claimed).toEqual(["Attack"]);
    unmount();
  });

  it("« Non merci », puis une attaque : elle part offerte, sans cadeau ni carte (ADR 0235)", () => {
    const { view, now, attack, claimed, unmount } = attacking();
    now().refuseAll();
    attack(0);
    const later = view(4_000_000);
    expect(later.session.know).toBeNull();
    expect(later.reward).toBeNull();
    expect(claimed).toEqual([]);
    unmount();
  });

  it("« Attaquer » : une attaque partie avant que le tuto commence compte, il ne la redemande pas", () => {
    const { view, now, attack, unmount } = attacking();
    expect(now().session.running).toBeNull();
    attack(1);
    expect(now().session.running).toBeNull();
    const later = view(4_000_000);
    expect(later.session.running).toBeNull();
    expect(later.session.memory.done.has("Attack")).toBe(true);
    expect(later.reward).toEqual({ id: "Attack", loot: tutorialLoot("Attack") });
    unmount();
  });

  it.each(CARDLESS_TUTORIALS)(
    "%s fini sous une fenêtre, puis le jeu rechargé : la récompense vient après, sans carte",
    (id) => {
      const menu = { open: true };
      const { claimed, view, unmount } = owing(id, menu);
      expect(view(9000).reward).toBeNull();
      menu.open = false;
      expect(view(9000 + TUTORIAL_BREATH_MS - 1).reward).toBeNull();
      expect(claimed).toEqual([]);
      const paid = view(9000 + TUTORIAL_BREATH_MS);
      expect(paid.reward).toEqual({ id, loot: tutorialLoot(id) });
      expect(paid.session.know).toBeNull();
      expect(view(60_000).session.know).toBeNull();
      expect(claimed).toEqual([id]);
      expect(window.localStorage.getItem(TUTORIALS_KEY)).toContain('"owed":[]');
      unmount();
    },
  );

  it.each(CARDLESS_TUTORIALS)(
    "%s : sa récompense dite une fois ; un tuto passé ou rejoué ensuite ne la redit pas",
    (id) => {
      const { claimed, view, now, happen, unmount } = owing(id, { open: false });
      expect(view(1000 + TUTORIAL_BREATH_MS).reward?.id).toBe(id);
      now().start(id);
      expect(now().reward).toBeNull();
      const { skip: leave } = now();
      leave();
      expect(now().session.running).toBeNull();
      expect(now().reward).toBeNull();
      expect(view(9000).reward).toBeNull();
      now().start(id);
      const played = view(9500, { tab: "stories", rubric: "reports" });
      happen([
        { type: "rewardOpened", at: 9500, auto: false } as GameEvent,
        { type: "rivalSpyFailed", at: 9500 } as GameEvent,
      ]);
      expect(played.reward).toBeNull();
      expect(now().session.running).toBeNull();
      expect(now().reward).toBeNull();
      expect(view(20_000).reward).toBeNull();
      expect(claimed).toEqual([id]);
      unmount();
    },
  );

  it("une récompense qui attend sous une fenêtre ne refait pas de rendu", () => {
    const { view, drawn, unmount } = owing("Report", { open: true });
    view(9000);
    const before = drawn();
    view(9250);
    expect(drawn()).toBe(before + 1);
    unmount();
  });
});

describe("la couche des tutos", () => {
  const idle = openSession({ done: new Set(), skipped: new Set() }, 0);
  const view = (over: Partial<TutorialView>): TutorialView => ({
    session: idle,
    band: null,
    ring: null,
    skip: () => undefined,
    skipAll: null,
    refuseAll: () => undefined,
    gotIt: () => undefined,
    learned: () => undefined,
    left: () => undefined,
    start: () => undefined,
    helpOpened: () => undefined,
    reward: null,
    ...over,
  });

  it("rien quand aucun tuto ne tourne : les zones vocales seules, vides", () => {
    const html = renderToStaticMarkup(
      createElement(TutorialLayer, { t, lang: "fr", view: view({}) }),
    );
    expect(html.replaceAll(/ class="[^"]*"/g, "")).toBe(
      '<div aria-live="polite"></div><div role="status" data-testid="tuto-reward-voice"></div>',
    );
  });

  it("l'objectif : chapitre, gestes, objectif, « Passer »", () => {
    const html = renderToStaticMarkup(
      createElement(TutorialBand, {
        t,
        band: { id: "Build", chapter: 1, done: 1, total: 3, taps: null },
        onSkip: () => undefined,
        onSkipAll: null,
      }),
    );
    expect(html).toContain('data-testid="tuto-band"');
    expect(html).toContain("II");
    expect(html).toContain(fillText(t("tuto.taps"), { n: 2, m: 3 }));
    expect(html).not.toMatch(/[●○✓]/u);
    expect(html).toContain(t("tuto.Build.goal"));
    expect(html).toContain('data-testid="tuto-skip"');
    expect(html).not.toContain('data-testid="tuto-skip-all"');
  });

  it("un geste répété : les touchers faits se disent aussi à voix haute (ADR 0085)", () => {
    const voice = (lang: Lang, taps: Band["taps"]): string | undefined => {
      const html = renderToStaticMarkup(
        createElement(TutorialBand, {
          t: (key) => translate(lang, key),
          band: { id: "BuildQueue", chapter: 1, done: 1, total: 2, taps },
          onSkip: () => undefined,
          onSkipAll: null,
        }),
      );
      return /role="img" aria-label="([^"]*)"/.exec(html)?.[1];
    };
    const taps = { done: 1, of: 2 };
    expect(voice("fr", taps)).toBe("Geste 2 sur 2, fait 1 fois sur 2");
    expect(voice("en", taps)).toBe("Step 2 of 2, done 1 of 2 times");
    expect(voice("fr", null)).toBe("Geste 2 sur 2");
    expect(voice("en", null)).toBe("Step 2 of 2");
  });

  it("« J'ai déjà joué » à côté de « Passer », pendant un tuto vu une saison d'avant (QV-19)", () => {
    const html = renderToStaticMarkup(
      createElement(TutorialBand, {
        t,
        band: { id: "Build", chapter: 1, done: 0, total: 3, taps: null },
        onSkip: () => undefined,
        onSkipAll: () => undefined,
      }),
    );
    expect(html).toContain('data-testid="tuto-skip-all"');
    const escaped = (text: string): string => text.replaceAll("'", "&#x27;");
    expect(html).toContain(escaped(t("tuto.skipAll")));
    expect(html).toContain(escaped(t("tuto.skipAllHint")));
  });

  it("ni anneau ni flèche dessinés à part (ADR 0092) ; « À savoir » une fois fini", () => {
    const html = renderToStaticMarkup(
      createElement(TutorialLayer, {
        lang: "fr",
        t,
        view: view({
          session: { ...idle, know: { id: "Build", shownAt: 0 } },
          ring: { top: 100, left: 200, width: 40, height: 40, inRail: false },
        }),
      }),
    );
    expect(html).not.toContain('data-testid="tuto-ring"');
    expect(html).not.toContain('data-testid="tuto-arrow"');
    expect(html).toContain('data-testid="tuto-know"');
    expect(html).toContain(t("tuto.gotIt"));
    expect(html).not.toContain('data-testid="tuto-reward"');
  });

  it("la récompense sous « À savoir » : seulement les ressources reçues", () => {
    const html = renderToStaticMarkup(
      createElement(TutorialLayer, {
        lang: "fr",
        t,
        view: view({
          session: { ...idle, know: { id: "Build", shownAt: 0 } },
          reward: { id: "Build", loot: { sugar: 40, bricks: 0, proteins: 0 } },
        }),
      }),
    );
    expect(html).toContain('data-testid="tuto-reward"');
    expect(html).toContain(t("tuto.reward"));
    expect(html).toContain(
      t("tuto.gain").replace("{n}", "40").replace("{name}", t("resource.sugar")),
    );
    expect(html).not.toContain(t("resource.bricks"));
  });
});
