import { MICRO, createPlayer, drawQuests } from "@o27/core";
import { enAddress, frAddress } from "@o27/data";
import type { TextKey } from "@o27/data";
import type * as React from "react";
import { createElement } from "react";
import type { ComponentType, ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Part } from "../game/lazyPart";
import { mountLive } from "../game/liveHooks.fixture";
import type { FriendLink } from "../game/useFriendBond";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { declared } from "../game/sheetRules";
import { openSession } from "../game/tutorialRun";
import type { TutorialView } from "../game/useTutorial";
import { AddressWait } from "./AddressWait";
import { FriendAction } from "./FriendAction";
import { FriendRequests } from "./FriendRequests";
import { HeroTasks } from "./HeroTasks";
import { MomentNotes } from "./MomentNotes";
import type { Moments } from "./MomentNotes";
import { OnDemand } from "./OnDemand";
import { TutorialLayer } from "./TutorialLayer";
import { Voice } from "./Voice";
import { propsOf } from "./heldHooks.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const nothing = (): void => undefined;
const draw = (node: unknown): string => renderToStaticMarkup(node as ReactNode);
const read = (html: string): string =>
  html
    .replaceAll(/<[^>]*>/g, " ")
    .replaceAll("&#x27;", "'")
    .replaceAll(/\s+/g, " ")
    .trim();
const regions = (html: string): string[] =>
  [...html.matchAll(/<[^>]*role="status"[^>]*>(<\/)?/g)].map((found) => found[1] ?? "déjà pleine");
const said = (node: unknown): string => {
  const voice = propsOf<{ readonly children: ReactNode }>(node, Voice);
  if (voice === null) throw new Error("aucune zone vocale");
  return read(draw(voice.children));
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("window", {
    setTimeout,
    clearTimeout,
    addEventListener: nothing,
    removeEventListener: nothing,
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("la zone vocale commune (F-11)", () => {
  it("naît vide, puis reçoit son texte ; démontée avant, elle n'attend plus rien", () => {
    const voice = mountLive(Voice, { children: "Avis envoyé" });
    const html = (): string => draw(voice.tree());
    expect(html()).toContain('role="status"');
    expect(read(html())).toBe("");
    vi.advanceTimersByTime(100);
    expect(read(html())).toBe("");
    vi.advanceTimersByTime(900);
    expect(read(html())).toBe("Avis envoyé");
    const gone = mountLive(Voice, { children: "Trop tard" });
    gone.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});

const QUIET: Moments = {
  doneNote: null,
  starved: 0,
  contest: null,
  landed: null,
  enlisted: null,
  beastNote: null,
  huntNote: null,
  loss: null,
};
const CLOSE = Object.fromEntries(Object.keys(QUIET).map((key) => [key, nothing])) as Record<
  keyof Moments,
  () => void
>;
const state = createPlayer(7, 0, 1000);
const player = { ...state, tier: 8, quests: drawQuests(state, 0) };

const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");
const sheet = (file: string): string => disk.readFileSync(new URL(file, import.meta.url), "utf8");

describe("les zones vocales de l'ADR 0164 naissent vides", () => {
  it("les notes du moment : leur conteneur est la zone, là avant elles, et lit chacune seule", () => {
    const notes = (moments: Moments): string =>
      draw(createElement(MomentNotes, { lang: "fr", state, moments, close: CLOSE }));
    expect(regions(notes(QUIET))).toEqual(["</"]);
    const two = notes({ ...QUIET, starved: 3, contest: { rank: 2 } });
    expect(two.match(/role="status"/g)).toHaveLength(1);
    expect(two).toMatch(/^<div[^>]*role="status" aria-atomic="false"/);
    expect(two).toMatch(/aria-atomic="true"[^>]*data-testid="starve-note"/);
    expect(two).toMatch(/aria-atomic="true"[^>]*data-testid="contest-note"/);
  });

  it("vide, un conteneur reste lu par le navigateur : hors du fil de la page, jamais caché", () => {
    const quests = {
      state: player,
      lang: "fr",
      onClaim: () => null,
      taken: null,
      takes: 0,
    } as const;
    const quiet = { lang: "fr", state, moments: QUIET, close: CLOSE } as const;
    for (const [file, html] of [
      ["./Notes.css", draw(createElement(MomentNotes, quiet))],
      ["./HeroLists.css", draw(createElement(HeroTasks, quests))],
    ] as const) {
      const zone = /<[^>]*role="status"[^>]*>/.exec(html)?.[0] ?? "";
      const name = /class="([\w-]+)"/.exec(zone)?.[1] ?? "sans classe";
      const empty = (property: string) => declared(sheet(file), `.${name}:empty`, property);
      expect(empty("position"), name).toBe("absolute");
      expect([empty("display"), empty("visibility")], name).toEqual([null, null]);
    }
  });

  it("le coffre d'une quête pris : la zone est là avant, son contenu y arrive", () => {
    const taken = { sugar: 120 * MICRO, bricks: 0, proteins: 40 * MICRO, energy: 0, boosts: 0 };
    const view = (loot: typeof taken | null): string =>
      draw(
        createElement(HeroTasks, {
          state: player,
          lang: "fr",
          onClaim: () => null,
          taken: loot,
          takes: 1,
        }),
      );
    expect(regions(view(null))).toEqual(["</"]);
    const after = view(taken);
    expect(after.match(/role="status"/g)).toHaveLength(1);
    const region = after.slice(after.indexOf('role="status"'));
    expect(region).toMatch(/^role="status"><span[^>]*>Récompense prise</);
    expect(region).toMatch(/aria-label="ATP\s: \+120".*aria-label="Protéines\s: \+40"/);
  });

  it("la carte « À savoir » : la zone est là avant elle, son texte y arrive", () => {
    const layer = (
      know: TutorialView["session"]["know"],
      reward: TutorialView["reward"] = null,
    ): string => {
      const session = { ...openSession({ done: new Set(), skipped: new Set() }, 0), know };
      const view = { session, band: null, ring: null, skipAll: null, reward };
      const doing = {
        ...{
          skip: nothing,
          gotIt: nothing,
          start: nothing,
          helpOpened: nothing,
          learned: nothing,
          left: nothing,
        },
        refuseAll: nothing,
      };
      const t = (key: TextKey): string => translate("fr", key);
      return draw(createElement(TutorialLayer, { t, lang: "fr", view: { ...view, ...doing } }));
    };
    const before = layer(null);
    expect(before.match(/<div class="tuto-live" aria-live="polite"><\/div>/g)).toHaveLength(1);
    expect(before).not.toContain("data-tuto-know");
    const after = layer({ id: "Build", shownAt: 0 });
    expect(after.match(/aria-live/g)).toHaveLength(1);
    expect(regions(after)).toEqual(["</"]);
    expect(after).toMatch(/<div class="tuto-live" aria-live="polite"><aside[^>]*data-tuto-know=""/);
    expect(after).toContain("</aside></div>");
    const quiet = layer(null, { id: "Spy", loot: { sugar: 40, bricks: 20, proteins: 0 } });
    expect(quiet).not.toContain("data-tuto-know");
    expect(quiet).toMatch(
      /role="status"[^>]*>Espionner, récompense\u00a0: \+40 ATP et \+20 Lipides<\/div>$/,
    );
    const css = sheet("./TutorialLayer.css");
    expect(declared(css, ".tuto-live", "position")).toBe("absolute");
  });

  it("un écran qu'on attend : l'attente se voit, et se dit après", () => {
    const waiting: Part<ComponentType<{ readonly lang: Lang }>> = {
      read: () => ({ status: "waiting" }),
      subscribe: () => nothing,
      start: () => Promise.resolve(),
    };
    const view = mountLive(OnDemand, { part: waiting, props: { lang: "fr" as const } });
    const html = draw(view.tree());
    expect(html).toContain('data-testid="on-demand-wait"');
    expect(regions(html)).toEqual(["</"]);
    expect(said(view.tree())).toBe(read(html));
  });

  it("la fiche d'un joueur, en attente : l'attente se voit, et se dit après ; un geste, non", () => {
    const choice = { act: null, text: "friends.taking", note: null, off: false } as const;
    const link = {
      ...{ choice, isFriend: false, moving: null, leads: false, isGone: false, hasMoved: false },
      ...{ move: nothing, end: () => Promise.resolve(false) },
    } satisfies FriendLink;
    const view = (more: Partial<FriendLink> = {}) =>
      mountLive(FriendAction, {
        ...{ lang: "fr", name: "Ragophe", isQuiet: true, onEnding: nothing, onEnded: nothing },
        link: { ...link, ...more },
      } as const).tree();
    expect(regions(draw(view()))).toEqual(["</", "</"]);
    expect(read(draw(view()))).toBe("Un instant…");
    expect(said(view())).toBe("Un instant…");
    expect(said(view({ hasMoved: true }))).toBe("");
  });

  it("les demandes pas arrivées : la phrase se voit, se dit après, et se redit après un essai", () => {
    const view = (isAsking: boolean) => {
      const lost = FriendRequests({
        ...{ lang: "fr", requests: null, seen: new Set<number>(), isAsking },
        ...{ onRequest: nothing, onRetry: nothing },
      });
      const { type, props } = lost as ReactElement<never>;
      return (type as (all: never) => unknown)(props);
    };
    expect(regions(draw(view(false)))).toEqual(["</"]);
    expect(said(view(false))).toBe("Vos demandes ne sont pas arrivées.");
    expect(said(view(true))).toBe("");
  });

  it("le déménagement vers la nouvelle adresse : pareil, dans les deux langues", () => {
    for (const [lang, texts] of [
      ["fr", frAddress],
      ["en", enAddress],
    ] as const) {
      const view = AddressWait({ lang, Voice });
      expect(regions(draw(view))).toEqual(["</"]);
      expect(said(view)).toBe(`${texts["address.wait.title"]} ${texts["address.wait.text"]}`);
      expect(read(draw(view))).toBe(said(view));
    }
  });
});
