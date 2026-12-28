import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createWorld } from "./game/addressWorld.fixture";
import { loadSession, LINK_KEY, SESSION_KEY } from "./game/session";
import { SAVE_KEY } from "./game/store";

const OLD = "origins-27.pages.dev";
const NEW = "origins27.com";

type World = ReturnType<typeof createWorld>;

interface Shown {
  readonly view?: { readonly kind: string };
  readonly onRetry?: () => void;
  readonly children?: unknown;
}

const screens = vi.hoisted((): unknown[] => []);

vi.mock("@fontsource/ibm-plex-mono/500.css", () => ({}));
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
  return props.view === undefined ? shownIn(props.children) : props;
}

function openPage(world: World, address: string) {
  const { browser } = world.tab(address);
  const page = { url: new URL(address), reloads: 0 };
  const listening = { addEventListener: () => undefined, removeEventListener: () => undefined };
  const location = {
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
  const documentElement = { lang: "", classList: { toggle: () => undefined } };
  vi.stubGlobal("navigator", { languages: ["en"], userAgent: "essai", maxTouchPoints: 0 });
  vi.stubGlobal("document", {
    ...listening,
    ...{ documentElement, referrer: "", visibilityState: "visible" },
    getElementById: () => ({}),
    querySelector: () => null,
  });
  vi.stubGlobal("window", {
    ...listening,
    ...{ location, crypto: globalThis.crypto, screen: { width: 375, height: 812 } },
    localStorage: browser.storage(),
    fetch: world.server.fetch,
    setTimeout: browser.later,
    clearTimeout: () => undefined,
    matchMedia: () => ({ matches: false, ...listening }),
    history: {
      state: null,
      replaceState: (_: unknown, __: string, to: string) => {
        page.url = new URL(to, page.url);
      },
    },
  });
  return { page, documentElement };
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
  const exchanged = world.server.state.calls.filter(({ path }) => path.includes("=pkce"));
  return {
    ...opened,
    ran: () => ran,
    screen: () => shownIn(screens.at(-1)),
    exchanged: exchanged.length,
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
});
