import { createPlayer } from "@o27/core";
import type * as React from "react";
import type { ComponentProps, ComponentType, FunctionComponent, ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { countGesturesOn, pendingGestures } from "../game/gestures";
import type { Part } from "../game/lazyPart";
import { mountLive } from "../game/liveHooks.fixture";
import type { GameStore } from "../game/store";
import type { Lang } from "../game/text";
import { declared } from "../game/sheetRules";
import { readTokens } from "../game/tokenSheet.fixture";
import { Dialog } from "./Dialog";
import type { DialogClose } from "./Dialog";
import { GuideWelcomeSheet } from "./GuideWelcomeSheet";
import { FriendLink } from "./LazyFriendLink";
import { GuideWelcome } from "./LazyGuideWelcome";
import type { OnDemand } from "./OnDemand";
import { QueuedWindows } from "./QueuedWindows";
import { propsOf, walk } from "./heldHooks.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

vi.mock("../game/tokens", () => ({ tokenMs: (name: string) => readTokens().seconds(name) * 1000 }));

type SheetProps = ComponentProps<typeof GuideWelcomeSheet>;
type Asked = ComponentProps<typeof OnDemand<SheetProps>>;
type Frame = ReactElement<{
  readonly close: DialogClose;
  readonly initialFocus: { readonly current: unknown };
  readonly children: (titleId: string, textId: string) => unknown;
}>;
type Touched = ReactElement<{
  readonly onClick?: () => void;
  readonly ref?: unknown;
  readonly "data-testid"?: string;
}>;

const nothing = (): void => undefined;
const SETTLED = readTokens().seconds("--dur-appear") * 1000;
const T0 = 1_800_000_000_000;
const state = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });

const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");
const sheet = (path: string) => disk.readFileSync(new URL(path, import.meta.url), "utf8");

function memory() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
}

let covered = false;
let look = (): void => undefined;

beforeEach(() => {
  covered = false;
  vi.useFakeTimers();
  vi.stubGlobal("document", { body: {}, querySelector: () => (covered ? {} : null) });
  vi.stubGlobal(
    "MutationObserver",
    class {
      constructor(run: () => void) {
        look = run;
      }
      observe = nothing;
      disconnect = nothing;
    },
  );
});

type Turn = ReactElement<SheetProps, FunctionComponent<SheetProps>>;
type Shown = ReactElement<{ readonly testId?: string; readonly close?: DialogClose }>;

function asked(props: SheetProps) {
  const live = mountLive(GuideWelcomeSheet, props);
  return () => live.tree() as Turn | null;
}

function opened({ settled = true } = {}) {
  const did: string[] = [];
  const shelf = memory();
  countGesturesOn(shelf);
  const turn = asked({
    lang: "fr",
    answer: () => did.push("répondu"),
    refuse: () => did.push("guide coupé"),
  })();
  if (turn === null) throw new Error("fenêtre absente");
  const frame = mountLive(turn.type, turn.props).tree() as Frame;
  if (settled) vi.advanceTimersByTime(SETTLED);
  const inside = walk(frame.props.children("titre", "texte")) as Touched[];
  const press = (id: string): void => {
    inside.find((one) => one.props["data-testid"] === id)?.props.onClick?.();
  };
  return { did, frame, inside, press, counted: () => pendingGestures(shelf) };
}

afterEach(() => {
  countGesturesOn(null);
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("la fenêtre d'accueil du guide (ADR 0235)", () => {
  const html = (lang: Lang): string =>
    renderToStaticMarkup(asked({ lang, answer: nothing, refuse: nothing })());

  it("la cellule dit ce qu'elle va faire et pourquoi, et deux réponses (ADR 0279)", () => {
    const fr = html("fr");
    expect(fr.indexOf("bâtir votre ville")).toBeGreaterThan(-1);
    expect(fr.indexOf("terriblement hostiles")).toBeGreaterThan(fr.indexOf("bâtir votre ville"));
    expect(fr).toMatch(/data-testid="guide-welcome-no"[^>]*>Non merci</);
    expect(fr).toMatch(/data-testid="guide-welcome-follow"[^>]*>Je te suis</);
    expect(fr.match(/class="button/g)).toHaveLength(2);
    const en = html("en");
    expect(en).toContain("No thanks");
    expect(en).toContain("I’ll follow you");
  });

  it("chaque message est court : deux lignes au plus sur un grand téléphone", () => {
    for (const lang of ["fr", "en"] as const) {
      const texts = [...html(lang).matchAll(/class="guide-welcome-text">([^<]*)</g)];
      expect(texts).toHaveLength(2);
      for (const [, text = ""] of texts) expect(text.length).toBeLessThanOrEqual(80);
    }
  });

  it("« Je te suis » : le guide reste, et le compteur le sait", () => {
    const { did, press, counted } = opened();
    press("guide-welcome-follow");
    expect(did).toEqual(["répondu"]);
    expect(counted()).toEqual({ welcomeSeen: 1, welcomeFollow: 1 });
  });

  it("« Non merci » : le guide se coupe avant que la fenêtre se ferme", () => {
    const { did, press } = opened();
    press("guide-welcome-no");
    expect(did).toEqual(["guide coupé", "répondu"]);
  });

  it("Échap ferme sans refuser : le guide commence", () => {
    const { did, frame, counted } = opened();
    frame.props.close.onClose();
    expect(did).toEqual(["répondu"]);
    expect(counted()).toEqual({ welcomeSeen: 1 });
  });

  it("un appui parti avant que la fenêtre soit posée ne refuse pas le guide", () => {
    const { did, frame, press, counted } = opened({ settled: false });
    vi.advanceTimersByTime(SETTLED - 1);
    press("guide-welcome-no");
    press("guide-welcome-follow");
    frame.props.close.onClose();
    expect(did).toEqual([]);
    expect(counted()).toEqual({ welcomeSeen: 1 });
    vi.advanceTimersByTime(1);
    press("guide-welcome-no");
    expect(did).toEqual(["guide coupé", "répondu"]);
  });

  it("une fiche déjà ouverte : la fenêtre attend qu'elle se ferme (G-18)", () => {
    covered = true;
    const shelf = memory();
    countGesturesOn(shelf);
    const turn = asked({ lang: "fr", answer: nothing, refuse: nothing });
    expect(turn()).toBeNull();
    expect(pendingGestures(shelf)).toEqual({});
    covered = false;
    look();
    const shown = turn();
    if (shown === null) throw new Error("fenêtre absente");
    mountLive(shown.type, shown.props);
    expect(pendingGestures(shelf)).toEqual({ welcomeSeen: 1 });
  });

  it("sur un écran bas, la fenêtre défile au lieu de sortir de l'écran", () => {
    const css = sheet("./GuideWelcomeSheet.css");
    expect(declared(css, ".guide-welcome", "max-height")).toBe("calc(100dvh - 2 * var(--space-4))");
    expect(declared(css, ".guide-welcome", "overflow-y")).toBe("auto");
  });

  it("le focus arrive sur « Je te suis »", () => {
    const { frame, inside } = opened();
    const follow = inside.find((one) => one.props["data-testid"] === "guide-welcome-follow");
    expect(follow?.props.ref).toBe(frame.props.initialFocus);
  });

  it("toucher à côté ne la ferme pas, et « réduire les animations » arrête la petite cellule", () => {
    const css = sheet("./GuideWelcomeSheet.css");
    expect(css).toMatch(/\.guide-welcome-veil \.dialog-backdrop \{\s*pointer-events: none;\s*\}/);
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{\s*\.guide-welcome-figure \{\s*animation: none;/,
    );
  });
});

describe("la fenêtre chargée à la demande (F-05, F-15)", () => {
  const lazy = (part: Part<ComponentType<SheetProps>>) => {
    const did: string[] = [];
    vi.stubGlobal("window", { addEventListener: nothing, removeEventListener: nothing });
    const props: SheetProps = { lang: "fr", answer: () => did.push("répondu"), refuse: nothing };
    const asked = GuideWelcome(props) as ReactElement<Asked, FunctionComponent<Asked>>;
    const shown = mountLive(asked.type, { ...asked.props, part }).tree();
    return { did, shown };
  };
  const part = (status: "waiting" | "failed"): Part<ComponentType<SheetProps>> => {
    const now = status === "waiting" ? { status } : { status, tries: 1 };
    return { read: () => now, subscribe: () => nothing, start: () => Promise.resolve() };
  };

  it("le temps qu'elle arrive, l'écran la sait en route : aucun tuto ne passe devant", () => {
    const { did, shown } = lazy(part("waiting"));
    expect(renderToStaticMarkup(shown as ReactElement)).toContain("data-sheet-wait");
    expect(did).toEqual([]);
  });

  it("elle ne vient pas : la panne se dit et se réessaie ; la fermer lance le guide", () => {
    const { did, shown } = lazy(part("failed"));
    const turn = shown as ReactElement<object, FunctionComponent<object>>;
    const failed = mountLive(turn.type, turn.props).tree() as Shown;
    expect(failed.type).toBe(Dialog);
    expect(failed.props.testId).toBe("on-demand-failed");
    expect(renderToStaticMarkup(failed)).toContain("Réessayer</button>");
    expect(did).toEqual([]);
    failed.props.close?.onClose();
    expect(did).toEqual(["répondu"]);
  });
});

describe("la fenêtre dans le jeu", () => {
  const shown = (due: boolean, covered = false) =>
    QueuedWindows({
      ...{
        news: { pending: false, shown: false },
        announcing: false,
        state,
        store: {} as GameStore,
      },
      ...{
        lang: "fr",
        onGo: nothing,
        tutorial: { refuseAll: nothing, session: { running: null, know: null } },
      },
      arrival: {
        ...{ covered, busy: covered || due },
        welcome: { due, refused: false, born: nothing, answer: nothing, again: nothing },
      },
    });

  it("après l'arrivée seulement, et le lien d'un ami attend son tour (G-18)", () => {
    expect(propsOf(shown(true), GuideWelcome)).not.toBeNull();
    expect(propsOf(shown(true), FriendLink)?.isHeld).toBe(true);
    expect(propsOf(shown(true, true), GuideWelcome)).toBeNull();
    expect(propsOf(shown(false), GuideWelcome)).toBeNull();
    expect(propsOf(shown(false), FriendLink)?.isHeld).toBe(false);
  });
});
