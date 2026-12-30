import type * as React from "react";
import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createWorld } from "./game/addressWorld.fixture";
import { EMPTY_PAGE_MARKS_KEY } from "./game/emptyPageKeys";
import { pendingGestures } from "./game/gestures";
import type { mountLive } from "./game/liveHooks.fixture";
import { loadSession, LINK_KEY, SESSION_KEY } from "./game/session";
import { ACCOUNT_RETRY_MS } from "./game/retry";
import { SAVE_KEY } from "./game/store";
import { translate } from "./game/text";
import type { Lang } from "./game/text";
import { walk } from "./ui/heldHooks.fixture";

const OLD = "origins-27.pages.dev";
const NEW = "origins27.com";

type World = ReturnType<typeof createWorld>;

interface Shown {
  readonly view?: { readonly kind: string };
  readonly moving?: boolean;
  readonly reason?: string;
  readonly onRetry?: () => void;
  readonly link?: unknown;
  readonly onDone?: () => void;
  readonly children?: unknown;
  readonly page?: (lang: Lang) => unknown;
  readonly language?: { readonly lang: () => Lang };
}

const screens = vi.hoisted((): unknown[] => []);
const held = vi.hoisted((): { mount?: typeof mountLive } => ({}));

vi.mock("@fontsource/ibm-plex-mono/500.css", () => ({}));
vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  const { liveHooks, mountLive } = await import("./game/liveHooks.fixture");
  held.mount = mountLive;
  return { ...real, ...liveHooks({ ...real }) };
});
vi.mock("react-dom/client", () => ({
  createRoot: () => ({ render: (screen: unknown) => screens.push(screen) }),
}));
vi.mock("./game/config", async (original) => ({
  ...(await original<object>()),
  SERVER: (await import("./game/addressServer.fixture")).SERVER,
}));

afterEach(() => {
  vi.unstubAllGlobals();
});

function withGame() {
  const world = createWorld();
  const mine = world.server.player(true, 30);
  world.storageOf(OLD).setItem(SESSION_KEY, JSON.stringify(mine));
  return { world, me: world.server.userOf(mine.access) };
}

async function departFrom(world: World): Promise<string> {
  let page = `https://${OLD}/`;
  while (!page.includes("#demenagement=")) {
    const visit = await world.visit(page);
    if (visit.kind !== "went") throw new Error("la page n'est pas partie");
    page = visit.url;
  }
  return page;
}

function askLinkOn(world: World, host: string): string {
  const asked = JSON.stringify({ verifier: "v", askedAt: Date.now() });
  world.storageOf(host).setItem(LINK_KEY, asked);
  return asked;
}

function playerAt(world: World, host: string) {
  const session = loadSession(world.storageOf(host), SESSION_KEY);
  return session === null ? null : world.server.userOf(session.access);
}

function shownIn(screen: unknown): Shown | null {
  const props = (screen as Partial<ReactElement<Shown>> | null | undefined)?.props;
  if (props === undefined) return null;
  if (props.page !== undefined) return shownIn(props.page(props.language?.lang() ?? "fr"));
  const shown = props.view ?? props.reason;
  return shown === undefined ? shownIn(props.children) : props;
}

function openPage(world: World, address: string) {
  const { browser } = world.tab(address);
  const page = { url: new URL(address), reloads: 0 };
  const listening = { addEventListener: () => undefined, removeEventListener: () => undefined };
  const location = {
    get href() {
      return page.url.href;
    },
    get hostname() {
      return page.url.hostname;
    },
    get pathname() {
      return page.url.pathname;
    },
    get search() {
      return page.url.search;
    },
    get hash() {
      return page.url.hash;
    },
    replace: () => undefined,
    reload: () => {
      page.reloads += 1;
    },
  };
  const rootElement = { dataset: {} as Record<string, string> };
  const documentElement = {
    lang: "",
    appendChild: (child: unknown) => child,
    classList: { add: () => undefined, toggle: () => undefined },
  };
  vi.stubGlobal("navigator", { languages: ["en"], userAgent: "essai", maxTouchPoints: 0 });
  vi.stubGlobal("document", {
    ...listening,
    ...{ body: documentElement, documentElement, referrer: "", visibilityState: "visible" },
    getElementById: () => rootElement,
    createElement: () => ({}),
    querySelector: () => null,
  });
  vi.stubGlobal("window", {
    ...listening,
    navigator: { userAgent: "essai" },
    ...{ location, crypto: globalThis.crypto, screen: { width: 375, height: 812 } },
    localStorage: browser.storage(),
    fetch: world.server.fetch,
    setTimeout: browser.later,
    clearTimeout: () => undefined,
    matchMedia: () => ({ matches: false, ...listening }),
    history: {
      state: null,
      length: 1,
      replaceState: (_: unknown, __: string, to = page.url.href) => {
        page.url = new URL(to, page.url);
      },
    },
  });
  return { page, documentElement, rootElement };
}

const settled = (): Promise<unknown> => new Promise((resolve) => setTimeout(resolve, 20));

async function boot(world: World, address: string) {
  vi.resetModules();
  screens.length = 0;
  world.server.state.calls.length = 0;
  const opened = openPage(world, address);
  const game = import("./main");
  let ran = false;
  void game.then(() => {
    ran = true;
  });
  await vi.waitFor(
    () => {
      expect(ran || screens.some((screen) => shownIn(screen) !== null)).toBe(true);
    },
    { timeout: 20_000 },
  );
  await import("./game/link");
  await settled();
  let drawn: ReturnType<typeof mountLive<object>> | undefined;
  const exchanged = world.server.state.calls.filter(({ path }) => path.includes("=pkce"));
  return {
    ...opened,
    ran: () => ran,
    screen: () => shownIn(screens.at(-1)),
    html: () => renderToStaticMarkup(screens.at(-1) as ReactNode),
    exchanged: exchanged.length,
    root: () => {
      const root = walk(screens.at(-1)).find(({ type }) => typeof type === "function");
      drawn ??= held.mount?.(root?.type as (props: object) => unknown, {});
      return walk(drawn?.tree()).map(({ props }) => props as Shown);
    },
  };
}

describe("au démarrage, tant que le serveur n'a pas dit où est la partie", () => {
  it.each(["?code=valable", "#error_code=otp_expired"])(
    "un lien ouvert à l'ancienne adresse (%s) : rien ne part, et le lien reste",
    async (link) => {
      const { world } = withGame();
      await departFrom(world);
      const asked = askLinkOn(world, OLD);
      world.storageOf(OLD).setItem(SAVE_KEY, "la partie");
      world.server.state.loseNextReply = true;
      const game = await boot(world, `https://${OLD}/${link}`);
      expect(game.page.url.href).toBe(`https://${OLD}/${link}`);
      expect(game.exchanged).toBe(0);
      expect(game.ran()).toBe(false);
      expect(game.screen()?.view).toEqual({ kind: "unreachable" });
      expect(world.storageOf(OLD).getItem(LINK_KEY)).toBe(asked);
      expect(world.storageOf(OLD).getItem(SESSION_KEY)).toBe("");
      expect(world.storageOf(OLD).getItem(SAVE_KEY)).toBe("la partie");
      expect(game.documentElement.lang).toBe("en");
      game.screen()?.onRetry?.();
      expect(game.page.reloads).toBe(1);
    },
    30_000,
  );

  it("réponse perdue à l'arrivée, puis un lien ouvert : la partie déménagée arrive quand même", async () => {
    const { world, me } = withGame();
    const arrival = await departFrom(world);
    world.server.state.loseNextReply = true;
    await world.visit(arrival);
    askLinkOn(world, NEW);
    world.server.state.loseNextReply = true;
    const page = `https://${NEW}/?code=valable`;
    await boot(world, page);
    const again = await world.visit(page);
    expect(playerAt(world, NEW)).toBe(me);
    expect(again.kind === "opened" && again.boot?.view).toEqual({ kind: "moved" });
    expect(world.server.state.reused).toEqual([]);
  }, 30_000);

  it("sans déménagement noté, le jeu démarre, ouvre le lien et nettoie l'adresse", async () => {
    const { world } = withGame();
    askLinkOn(world, OLD);
    const game = await boot(world, `https://${OLD}/?code=valable`);
    expect(game.ran()).toBe(true);
    expect(game.exchanged).toBe(1);
    expect(game.page.url.href).toBe(`https://${OLD}/`);
    expect(world.storageOf(OLD).getItem(LINK_KEY)).toBe("");
  }, 30_000);

  it("les pages vides d'avant se comptent dès que le jeu démarre (ADR 0260)", async () => {
    const world = createWorld();
    world.storageOf(NEW).setItem(EMPTY_PAGE_MARKS_KEY, "rm");
    const game = await boot(world, `https://${NEW}/`);
    expect(game.ran()).toBe(true);
    expect(world.storageOf(NEW).getItem(EMPTY_PAGE_MARKS_KEY)).toBe("");
    expect(pendingGestures(world.storageOf(NEW))).toEqual({ emptyReload: 1, emptyShown: 1 });
  }, 30_000);

  it.each([
    ["un déménagement attend", true],
    ["rien n'attend", false],
  ])(
    "compte d'arrivée refusé, %s : la fiche de la session perdue le sait",
    async (_, waits) => {
      const { world } = withGame();
      const arrival = await departFrom(world);
      const refused = JSON.stringify({ access: "X", refresh: "inconnu" });
      world.storageOf(NEW).setItem(SESSION_KEY, refused);
      if (waits) await world.visit(arrival);
      const game = await boot(world, `https://${NEW}/`);
      expect(game.root().find(({ moving }) => moving !== undefined)?.moving).toBe(waits);
    },
    30_000,
  );

  it("le jeu prévient le secours de la page vide qu'il attend sa langue (ADR 0260)", async () => {
    const { world } = withGame();
    const game = await boot(world, await departFrom(world));
    expect(game.rootElement.dataset.waitsLanguage).toBe("true");
  }, 30_000);

  it("un lien refusé et une partie qui arrive : une fenêtre, puis l'autre", async () => {
    const { world, me } = withGame();
    const { hash } = new URL(await departFrom(world));
    const game = await boot(world, `https://${NEW}/?error_code=otp_expired${hash}`);
    const link = () => game.root().find((props) => "link" in props);
    const view = () => game.root().find((props) => "view" in props)?.view;
    expect(link()).toBeDefined();
    expect(view()).toBeUndefined();
    link()?.onDone?.();
    expect(link()).toBeUndefined();
    expect(view()).toEqual({ kind: "moved" });
    expect(playerAt(world, NEW)).toBe(me);
  }, 30_000);

  it("une partie qui arrive sans lien : sa fenêtre s'ouvre tout de suite", async () => {
    const { world } = withGame();
    const game = await boot(world, await departFrom(world));
    expect(game.root().find((props) => "view" in props)?.view).toEqual({ kind: "moved" });
  }, 30_000);

  it("dans la partie d'essai, sans fiche du lien, la fenêtre du déménagement n'attend personne", async () => {
    const { world } = withGame();
    const { hash } = new URL(await departFrom(world));
    world.storageOf(NEW).setItem("o27.essai.vitesse", "60");
    const game = await boot(world, `https://${NEW}/?error_code=otp_expired${hash}`);
    expect(game.root().some((props) => "link" in props)).toBe(false);
    expect(game.root().find((props) => "view" in props)?.view).toEqual({ kind: "moved" });
  }, 30_000);

  it("trop de comptes créés à l'arrivée : l'attente se voit, se compte, et la page se recharge seule", async () => {
    const { world } = withGame();
    const arrival = await departFrom(world);
    world.server.state.crowded = true;
    const game = await boot(world, arrival);
    expect(game.ran()).toBe(false);
    expect(game.screen()?.reason).toBe("crowded");
    expect(game.html()).toContain(translate("en", "crowded.title"));
    expect(game.documentElement.lang).toBe("en");
    expect(game.page.url.href).toBe(arrival);
    expect(pendingGestures(world.storageOf(NEW))).toEqual({ crowdedSeen: 1 });
    world.advance(ACCOUNT_RETRY_MS - 1);
    expect(game.page.reloads).toBe(0);
    world.advance(1);
    expect(game.page.reloads).toBe(1);
    expect((await boot(world, arrival)).screen()?.reason).toBe("crowded");
    expect(pendingGestures(world.storageOf(NEW))).toEqual({ crowdedSeen: 1 });
  }, 30_000);
});
