import { HEROES, HERO_IDS } from "@o27/data";
import type { HeroId } from "@o27/data";
import type * as React from "react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fighter } from "../game/essences.fixture";
import { followWaits } from "../game/followWait";
import { formedReveal } from "../game/formedHeroes";
import { rarityOf } from "../game/heroView";
import { heroGainFact } from "../game/revealFacts";
import { mountLive } from "../game/liveHooks.fixture";
import type { Lang } from "../game/text";
import { useFormedParty } from "../game/useFormedParty";
import { Dialog } from "./Dialog";
import { HeroFormedScene, HeroFormedSheet } from "./HeroFormedSheet";
import { HeroTeam } from "./HeroTeam";
import { propsOf, walk } from "./heldHooks.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});
const noted = vi.hoisted(() => vi.fn());
vi.mock("../game/gestures", () => ({ noteGesture: noted }));
const cues = vi.hoisted(() => vi.fn());
vi.mock("../game/soundAsk", () => ({ askCue: cues }));
vi.mock("../game/tokens", async (original) => ({
  ...(await original<object>()),
  tokenMs: () => 100,
}));

const noop = (): void => undefined;
const page = (hero: HeroId, lang: Lang = "fr"): string =>
  renderToStaticMarkup(createElement(HeroFormedScene, { hero, lang, onDone: noop }));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  vi.stubGlobal("window", { setTimeout, clearTimeout });
  noted.mockClear();
  cues.mockClear();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("la fête d'un héros formé par ses combats (ADR 0256)", () => {
  it("la carte du héros, son titre, un seul bouton, et aucun coffre", () => {
    const html = page("heros-mosasaure");
    expect(html).toContain('data-testid="hero-formed"');
    expect(html).toContain("Formé par vos combats");
    expect(html).toContain("Mosasaure");
    expect(html.match(/class="button"/g)).toHaveLength(1);
    expect(html).not.toMatch(/capsule-egg|capsule-lip|hero-guaranteed/);
    expect(page("heros-mosasaure", "en")).not.toContain("Formé");
  });

  it("la fête a sa croix (G-17), et le focus reste sur « Continuer »", () => {
    const onDone = vi.fn();
    const props = { hero: "heros-mosasaure" as const, lang: "fr" as const, onDone };
    const view = mountLive(HeroFormedScene, props);
    expect(page("heros-mosasaure")).toMatch(/<\/h2><button[^>]*data-testid="glyph-close"/);
    const dialog = propsOf(view.tree(), Dialog);
    const inside = dialog?.children as (titleId: string, textId: string) => unknown;
    const next = walk(inside("titre", "texte")).find(
      ({ props: held }) =>
        (held as { "data-testid"?: string })["data-testid"] === "hero-formed-next",
    );
    expect((next?.props as { ref?: unknown }).ref).toBe(dialog?.initialFocus);
    dialog?.close?.onClose();
    expect(onDone).toHaveBeenCalledOnce();
  });

  it("la fête décrit le héros débloqué, jamais un compte d'essences", () => {
    const html = page("heros-mosasaure");
    const id = /aria-describedby="([^"]+)"/.exec(html)?.[1];
    expect(id).toBeDefined();
    expect(html).toContain(
      `<p id="${String(id)}" class="voice-only">Héros débloqué\u00A0: Mosasaure, Légendaire.</p>`,
    );
    expect(html).not.toContain('role="status"');
  });

  it("la fête finie rend le focus au héros", () => {
    const card = { focus: noop };
    const querySelector = vi.fn(() => card);
    vi.stubGlobal("document", { querySelector });
    const props = { hero: "heros-mosasaure" as const, lang: "fr" as const, onDone: noop };
    const dialog = propsOf(mountLive(HeroFormedScene, props).tree(), Dialog);
    expect(dialog?.returnFocus?.()).toBe(card);
    expect(querySelector).toHaveBeenCalledWith('[data-testid="hero-card-heros-mosasaure"]');
  });

  it("chaque héros a sa fête, sans compte d'essences ni jauge", () => {
    for (const hero of HERO_IDS) {
      expect(page(hero)).toContain('data-testid="reveal-card"');
      expect(heroGainFact("fr", formedReveal(hero))).toEqual([]);
      expect(formedReveal(hero).need).toBe(HEROES.rarities[rarityOf(hero)].cells);
    }
  });

  it("elle attend son tour derrière les autres fenêtres", () => {
    const props = { hero: "heros-mosasaure" as const, lang: "fr" as const, onDone: noop };
    const view = mountLive(HeroFormedSheet, { ...props, isHeld: true });
    expect(view.tree()).toBeNull();
  });

  it("la fête sonne une fois, puis se calme ; un toucher la calme tout de suite", () => {
    const reveal = formedReveal("heros-mosasaure");
    const Party = (props: { readonly onDone: () => void }) => useFormedParty(reveal, props.onDone);
    const view = mountLive(Party, { onDone: noop });
    const now = () => view.tree() as ReturnType<typeof useFormedParty>;
    expect(noted.mock.calls).toEqual([["heroFormed"]]);
    expect(now().calm).toBe(false);
    now().touch();
    expect(now().calm).toBe(true);
    vi.runAllTimers();
    expect(cues).toHaveBeenCalledOnce();
    expect(noted).toHaveBeenCalledWith("heroPartySkip");
  });

  it("posée puis lue, un toucher la ferme", () => {
    const reveal = formedReveal("heros-mosasaure");
    const onDone = vi.fn();
    const view = mountLive(() => useFormedParty(reveal, onDone), {});
    const touch = () => {
      (view.tree() as ReturnType<typeof useFormedParty>).touch();
    };
    touch();
    touch();
    expect(onDone).not.toHaveBeenCalled();
    view.tree();
    vi.advanceTimersByTime(100);
    touch();
    expect(onDone).toHaveBeenCalledOnce();
  });
});

describe("la porte de la collection attire l'œil (ADR 0256)", () => {
  const door = (waiting: number) => {
    const onCollection = vi.fn();
    const state = fighter({ waiting });
    const team = { state, lang: "fr" as const, help: null, onOrder: () => true, onCollection };
    const live = mountLive(HeroTeam, { ...team, onOpenHero: noop, onChests: noop });
    const button = walk(live.tree()).find(
      ({ props }) =>
        (props as { "data-testid"?: string })["data-testid"] === "hero-collection-door",
    );
    if (button === undefined) throw new Error("une porte attendue");
    const props = button.props as { onClick: () => void; "aria-label": string };
    return { state, onCollection, label: props["aria-label"], press: props.onClick };
  };

  it("elle le dit, puis se tait dès qu'on la touche", () => {
    const kept = new Map<string, string>();
    vi.stubGlobal("window", {
      ...{ setTimeout, clearTimeout },
      localStorage: {
        getItem: (key: string) => kept.get(key) ?? null,
        setItem: (key: string, value: string) => kept.set(key, value),
      },
    });
    const { state, onCollection, label, press } = door(3);
    expect(label).toContain("Un héros à suivre");
    expect(followWaits(state)).toBe(true);
    press();
    expect(onCollection).toHaveBeenCalledOnce();
    expect(followWaits(state)).toBe(false);
    expect(door(3).label).not.toContain("Un héros à suivre");
  });

  it("rien à dire quand rien n'attend", () => {
    expect(door(0).label).not.toContain("Un héros à suivre");
  });
});
