import { en, fr } from "@o27/data";
import type * as React from "react";
import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Browser } from "./addressBoot";
import { mountLive } from "./game/liveHooks.fixture";
import { device } from "./game/passageServer.fixture";
import { PASSAGE_KEY } from "./game/passageRecord";
import { settlePassage } from "./passageBoot";
import { ErrorBoundary } from "./ui/ErrorBoundary";
import type { Speech } from "./ui/Spoken";
import type { LinkReturn } from "./game/linkAddress";
import type { Lang } from "./game/text";

interface Entered {
  readonly side: string;
  readonly render: (page: (lang: Lang) => ReactNode) => void;
}

const room = vi.hoisted(() => ({
  entered: [] as string[],
  finished: 0,
  finish: () => Promise.resolve(),
}));

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  const { liveHooks } = await import("./game/liveHooks.fixture");
  return { ...real, ...liveHooks({ ...real }) };
});

vi.mock("./passageRoom", () => ({
  enterPassage: (place: Entered, start: string): Promise<void> => {
    room.entered.push(`${place.side} ${start}`);
    place.render((lang) => `la page du passage (${lang})`);
    return Promise.resolve();
  },
  finishPassage: () => {
    room.finished += 1;
    return room.finish();
  },
}));

let heard: (event: { readonly key: string | null }) => void = () => undefined;

beforeEach(() => {
  Object.assign(room, { entered: [], finished: 0 });
  room.finish = () => Promise.resolve();
  vi.stubGlobal("window", {
    addEventListener: (_: string, run: typeof heard) => {
      heard = run;
    },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const SESSION = { access: "a", refresh: "r" };
const IPHONE = { userAgent: "Mozilla/5.0 (iPhone) CriOS/140", maxTouchPoints: 5 };
const settled = () => new Promise((done) => setTimeout(done, 0));
const spoken = (lang: Lang): Speech => ({ lang: () => lang, subscribe: () => () => undefined });

function lateLanguage(first: Lang) {
  const listeners = new Set<() => void>();
  let now = first;
  const language: Speech = {
    lang: () => now,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
  const comes = (lang: Lang): void => {
    now = lang;
    for (const listener of listeners) listener();
  };
  return { language, comes, listeners };
}

type SpokenPart = ReactElement<unknown, (props: unknown) => ReactNode>;
const open = ({ type, props }: SpokenPart) => {
  const { tree, unmount } = mountLive(type, props);
  return { told: () => renderToStaticMarkup(tree() as ReactNode), unmount };
};

interface Barrier {
  readonly fallback: SpokenPart;
  readonly children: SpokenPart;
}

interface Visit {
  readonly iphoneApp?: boolean;
  readonly session?: boolean;
  readonly off?: boolean;
  readonly locked?: boolean;
  readonly language?: Speech;
  readonly link?: LinkReturn["kind"];
}

function visit(saved: unknown, at: Visit = {}) {
  const {
    iphoneApp = false,
    session = true,
    off = false,
    locked = true,
    language = spoken("fr"),
    link = "none",
  } = at;
  const { storage } = device(session ? SESSION : null);
  if (saved !== null) storage.setItem(PASSAGE_KEY, JSON.stringify(saved));
  const drawn: ReactElement[] = [];
  const count = { reloads: 0 };
  const browser = {
    location: { pathname: "/" },
    storage: () => storage,
    reload: () => (count.reloads += 1),
    later: () => undefined,
    ...(locked ? { locks: { request: () => undefined } } : {}),
  } as unknown as Browser;
  const door = settlePassage({
    ...{ browser, iphoneApp, link, ...IPHONE, language },
    server: off ? null : { url: "https://serveur.test", key: "k" },
    render: (page) => drawn.push(page as ReactElement),
  });
  return { door, drawn, count, storage };
}

describe("la porte du passage au chargement (ADR 0237)", () => {
  it("une partie ordinaire s'ouvre sans rien charger de plus", async () => {
    expect(await visit(null).door).toMatchObject({ side: "browser", browser: "chrome" });
    expect(room.entered).toEqual([]);
    expect(room.finished).toBe(0);
  });

  it("sans serveur, il n'y a pas de passage", async () => {
    expect(await visit({ step: "gone" }, { off: true }).door).toBeNull();
    expect(room.entered).toEqual([]);
  });

  it("l'application neuve demande ; un départ en cours reprend", async () => {
    await visit(null, { iphoneApp: true, session: false }).door;
    await visit({ step: "gone" }).door;
    expect(room.entered).toEqual(["app ask", "browser resume"]);
  });

  it("un lien refusé pendant un départ : adresse nettoyée, page rechargée, étape gardée", async () => {
    const urls: unknown[] = [];
    vi.stubGlobal("window", {
      addEventListener: () => undefined,
      history: { replaceState: (_: unknown, __: string, url: unknown) => urls.push(url) },
    });
    const { door, count, storage } = visit({ step: "gone" }, { link: "refused" });
    void door;
    await settled();
    expect(urls).toEqual(["/"]);
    expect(count.reloads).toBe(1);
    expect(room.entered).toEqual([]);
    expect(storage.getItem(PASSAGE_KEY)).toBe('{"step":"gone"}');
    await visit({ step: "gone" }).door;
    expect(room.entered).toEqual(["browser resume"]);
  });

  it("sans verrou, ni écran ni porte ; ce qui est déjà en route se finit", async () => {
    const without = { locked: false };
    const fresh = visit(null, { ...without, iphoneApp: true, session: false });
    expect(await fresh.door).toBeNull();
    expect(await visit(null, without).door).toBeNull();
    expect(room.entered).toEqual([]);
    await visit({ step: "gone" }, without).door;
    await visit({ step: "erase", secret: "s", loser: SESSION }, without).door;
    await settled();
    expect(room.entered).toEqual(["browser resume"]);
    expect(room.finished).toBe(1);
  });

  it("la langue du joueur, arrivée en retard, change la page déjà ouverte et sa panne", async () => {
    const { language, comes, listeners } = lateLanguage("en");
    const { door, drawn } = visit({ step: "gone" }, { language });
    await door;
    const { props } = drawn.at(-1) as ReactElement<Barrier>;
    const page = open(props.children);
    const crash = open(props.fallback);
    expect(page.told()).toBe("la page du passage (en)");
    expect(crash.told()).toContain(en["crash.title"]);
    comes("fr");
    expect(page.told()).toBe("la page du passage (fr)");
    expect(crash.told()).toContain(fr["crash.title"]);
    expect(drawn).toHaveLength(1);
    page.unmount();
    crash.unmount();
    expect(listeners.size).toBe(0);
    expect(room.entered).toEqual(["browser resume"]);
  });

  it("une erreur de rendu du passage propose de recharger, sans toucher à l'étape", async () => {
    const { door, drawn, storage } = visit({ step: "gone" });
    await door;
    const barrier = drawn.at(-1) as ReactElement<Barrier>;
    expect(barrier.type).toBe(ErrorBoundary);
    expect(renderToStaticMarkup(barrier.props.children)).toBe("la page du passage (fr)");
    expect(renderToStaticMarkup(barrier.props.fallback)).toContain('data-testid="crash-reload"');
    expect(storage.getItem(PASSAGE_KEY)).toBe('{"step":"gone"}');
  });

  it("un effacement à finir part en arrière-plan, et sa panne n'empêche pas de jouer", async () => {
    room.finish = () => Promise.reject(new Error("coupé"));
    const erase = { step: "erase", secret: "s", loser: SESSION };
    expect(await visit(erase).door).not.toBeNull();
    await settled();
    expect(room.finished).toBe(1);
    expect(room.entered).toEqual([]);
  });

  it("un autre onglet qui emporte la partie recharge celui-ci, pas un simple début", async () => {
    const { door, count, storage } = visit(null);
    await door;
    storage.setItem(PASSAGE_KEY, JSON.stringify({ step: "find" }));
    heard({ key: PASSAGE_KEY });
    expect(count.reloads).toBe(0);
    storage.setItem(PASSAGE_KEY, JSON.stringify({ step: "gone" }));
    heard({ key: "autre" });
    expect(count.reloads).toBe(0);
    heard({ key: PASSAGE_KEY });
    expect(count.reloads).toBe(1);
  });
});

async function forget(): Promise<void> {
  vi.resetModules();
  const [{ speak }, fr] = await Promise.all([
    import("./game/spoken"),
    import("@o27/data/texts-fr"),
  ]);
  speak("fr", fr);
}

describe("le morceau du passage tarde (F-05)", () => {
  const SWAP = {
    ...{ step: "swap", secret: "s", keep: "coming", erase: true },
    ...{ coming: SESSION, here: { access: "b", refresh: "t" } },
  };

  async function slow() {
    await forget();
    let arrive = (): void => undefined;
    const held = new Promise<void>((resolve) => (arrive = resolve));
    const entered: string[] = [];
    vi.doMock("./passageRoom", async () => {
      await held;
      return {
        enterPassage: (_: unknown, start: string) => {
          entered.push(start);
          return Promise.resolve();
        },
      };
    });
    const { settlePassage: settle } = await import("./passageBoot");
    const { storage } = device(SESSION);
    storage.setItem(PASSAGE_KEY, JSON.stringify(SWAP));
    const before = new Map(storage.items);
    const [drawn, timers]: [ReactElement[], { run: () => void; ms: number }[]] = [[], []];
    let isOpen = false;
    void settle({
      ...{ iphoneApp: true, link: "none" as const, ...IPHONE, language: spoken("fr") },
      browser: {
        ...{ storage: () => storage, reload: () => undefined },
        later: (run: () => void, ms: number) => timers.push({ run, ms }),
      } as unknown as Browser,
      server: { url: "https://serveur.test", key: "k" },
      render: (page) => drawn.push(page as ReactElement),
    }).then(() => (isOpen = true));
    const shown = () => drawn.map((page) => renderToStaticMarkup(page));
    const untouched = () => {
      expect(storage.items).toEqual(before);
    };
    return { arrive, entered, timers, shown, untouched, isOpen: () => isOpen };
  }

  it("une attente se voit, puis la panne avec « Réessayer », sans toucher à aucune clé", async () => {
    const { timers, shown, untouched, entered, isOpen } = await slow();
    expect(shown()).toEqual([]);
    const [soon, late] = [...timers].sort((a, b) => a.ms - b.ms);
    expect(soon?.ms).toBeLessThan(1000);
    soon?.run();
    expect(shown().at(-1)).toContain("Un instant…");
    untouched();
    expect(late?.ms).toBe(10_000);
    late?.run();
    expect(shown().at(-1)).toContain("Le jeu ne répond pas");
    expect(shown().at(-1)).toContain("Réessayer");
    untouched();
    await settled();
    expect(entered).toEqual([]);
    expect(isOpen()).toBe(false);
  });

  it("arrivé après la panne, le passage s'ouvre ; rien ne le recouvre ensuite", async () => {
    const { arrive, timers, shown, entered, isOpen } = await slow();
    for (const { run } of timers) run();
    const count = shown().length;
    arrive();
    await expect.poll(isOpen).toBe(true);
    expect(entered).toEqual(["resume"]);
    for (const { run } of timers) run();
    expect(shown()).toHaveLength(count);
  });
});

describe("le morceau du passage n'arrive pas", () => {
  it("la page de panne se montre, la partie en route ne s'ouvre pas deux fois", async () => {
    await forget();
    vi.doMock("./passageRoom", () => {
      throw new Error("morceau absent");
    });
    const { settlePassage: settle } = await import("./passageBoot");
    const { storage } = device(SESSION);
    storage.setItem(PASSAGE_KEY, JSON.stringify({ step: "gone" }));
    const drawn: ReactElement[] = [];
    let opened = false;
    void settle({
      ...{ iphoneApp: false, link: "none" as const, ...IPHONE, language: spoken("fr") },
      browser: {
        ...{ storage: () => storage, reload: () => undefined, later: () => undefined },
      } as unknown as Browser,
      server: { url: "https://serveur.test", key: "k" },
      render: (page) => drawn.push(page as ReactElement),
    }).then(() => (opened = true));
    await expect.poll(() => drawn.length).toBe(1);
    const { children } = (drawn[0] as ReactElement<Barrier>).props;
    expect(renderToStaticMarkup(children)).toContain('data-testid="late"');
    expect(opened).toBe(false);
    const { takeCrashes } = await import("./game/crash");
    expect(takeCrashes()).toEqual(["morceau_absent"]);
  });
});
