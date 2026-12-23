import { MICRO, createPlayer, drawQuests } from "@o27/core";
import { enAddress, frAddress } from "@o27/data";
import type * as React from "react";
import { createElement } from "react";
import type { ComponentType, ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Community } from "../game/community";
import type { Part } from "../game/lazyPart";
import { mountLive } from "../game/liveHooks.fixture";
import type { Lang } from "../game/text";
import { AddressWait } from "./AddressWait";
import { FeedbackPanel } from "./FeedbackPanel";
import { HeroTasks } from "./HeroTasks";
import { MomentNotes } from "./MomentNotes";
import type { Moments } from "./MomentNotes";
import { OnDemand } from "./OnDemand";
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
  contestRank: null,
  landed: null,
  enlisted: null,
  beastNote: null,
  tamed: false,
  huntNote: null,
  loss: null,
};
const CLOSE = Object.fromEntries(Object.keys(QUIET).map((key) => [key, nothing])) as Record<
  keyof Moments,
  () => void
>;
const state = createPlayer(7, 0, 1000);

describe("aucune zone vocale ne naît avec son texte", () => {
  it("les notes du moment : leur conteneur est la zone, là avant elles, et lit chacune seule", () => {
    const notes = (moments: Moments): string =>
      draw(createElement(MomentNotes, { lang: "fr", state, moments, close: CLOSE }));
    expect(regions(notes(QUIET))).toEqual(["</"]);
    const two = notes({ ...QUIET, starved: 3, contestRank: 2 });
    expect(two.match(/role="status"/g)).toHaveLength(1);
    expect(two).toMatch(/^<div[^>]*role="status" aria-atomic="false"/);
    expect(two).toMatch(/aria-atomic="true"[^>]*data-testid="starve-note"/);
    expect(two).toMatch(/aria-atomic="true"[^>]*data-testid="contest-note"/);
  });

  it("vide, un conteneur reste lu par le navigateur : hors du fil de la page, jamais caché", () => {
    const fs = (
      globalThis as unknown as {
        process: {
          getBuiltinModule: (name: "node:fs") => {
            readFileSync: (path: URL, encoding: "utf8") => string;
          };
        };
      }
    ).process.getBuiltinModule("node:fs");
    for (const [sheet, rule] of [
      ["./Notes.css", /\.notes:empty \{([^}]*)\}/],
      ["./HeroLists.css", /\.hero-taken:empty \{([^}]*)\}/],
    ] as const) {
      const css = fs.readFileSync(new URL(sheet, import.meta.url), "utf8");
      const empty = rule.exec(css)?.[1] ?? "";
      expect(empty).toContain("position: absolute");
      expect(empty).not.toMatch(/display|visibility/);
    }
  });

  it("le coffre d'une quête pris : la zone est là avant, son contenu y arrive", () => {
    const player = { ...state, tier: 8, quests: drawQuests(state, 0) };
    const taken = { sugar: 120 * MICRO, bricks: 0, proteins: 40 * MICRO, energy: 0, boosts: 0 };
    const view = (loot: typeof taken | null): string =>
      draw(
        createElement(HeroTasks, { state: player, lang: "fr", onClaim: () => null, taken: loot }),
      );
    expect(regions(view(null))).toEqual(["</"]);
    const after = view(taken);
    expect(after.match(/role="status"/g)).toHaveLength(1);
    const region = after.slice(after.indexOf('role="status"'));
    expect(region).toMatch(/^role="status"><span[^>]*>Coffre de héros pris</);
    expect(region).toMatch(/aria-label="ATP\s: \+120".*aria-label="Protéines\s: \+40"/);
  });

  it("l'avis envoyé : le merci se voit, et se dit après", async () => {
    const community = { sendFeedback: () => Promise.resolve("done") } as unknown as Community;
    const panel = mountLive(FeedbackPanel, { community, lang: "fr" });
    const form = panel.tree() as ReactElement<{
      readonly onSubmit: (event: { readonly preventDefault: () => void }) => void;
    }>;
    form.props.onSubmit({ preventDefault: nothing });
    await Promise.resolve();
    const html = draw(panel.tree());
    expect(html).toContain('data-testid="feedback-done"');
    expect(regions(html)).toEqual(["</"]);
    expect(said(panel.tree())).toBe(read(html));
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
