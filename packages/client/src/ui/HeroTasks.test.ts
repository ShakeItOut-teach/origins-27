import { createPlayer, drawQuests } from "@o27/core";
import type { OrderResult } from "@o27/core";
import type { HeroId } from "@o27/data";
import type * as React from "react";
import { createElement } from "react";
import type { Key, ReactElement, RefObject } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { ChestLoot } from "../game/chestLoot";
import { mountLive } from "../game/liveHooks.fixture";
import { isScience, setScience } from "../game/text";
import { HeroSheet } from "./HeroSheet";
import { HeroTasks } from "./HeroTasks";
import type { HeroView } from "../game/heroView";
import { HeroesView } from "./HeroesView";
import { propsOf, walk } from "./heldHooks.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const fresh = createPlayer(7, 0, 1000);
const state = { ...fresh, tier: 8, quests: drawQuests(fresh, 0) };

interface Home {
  readonly onClaim?: (index: number) => ChestLoot | null;
  readonly taken: ChestLoot | null;
  readonly takes: number;
}

function voice(home: Home): { readonly zone: Key | null; readonly said: Key | null } {
  const tasks = HeroTasks({
    state,
    lang: "fr",
    onClaim: () => null,
    taken: home.taken,
    takes: home.takes,
  });
  const zone = walk(tasks).find(
    (one) => (one.props as { readonly role?: string }).role === "status",
  );
  const [said] = walk(zone?.props.children);
  return { zone: zone?.key ?? null, said: said?.key ?? null };
}

describe("les quêtes de longue sortie", () => {
  it("écrivent la durée qu'elles demandent", () => {
    const quest = { target: 1, progress: 0, claimed: false };
    const quests = {
      day: 1,
      items: [
        { ...quest, id: "farExpedition", challenge: false },
        { ...quest, id: "challengeFarHunt", challenge: true },
      ] as const,
    };
    for (const [lang, harvest, hunt] of [
      [
        "fr",
        "Ramenez une récolte d’au moins 10\u00A0minutes",
        "Gagnez une chasse d’au moins 8\u00A0minutes",
      ],
      [
        "en",
        "Bring back a harvest of 10\u00A0minutes or more",
        "Win a hunt of 8\u00A0minutes or more",
      ],
    ] as const) {
      const html = renderToStaticMarkup(
        createElement(HeroTasks, {
          state: { ...state, quests },
          ...{ lang, taken: null, takes: 0, onClaim: () => null },
        }),
      );
      expect(html).toContain(`<strong>${harvest}</strong>`);
      expect(html).toContain(`<strong>${hunt}</strong>`);
    }
  });
});

describe("la quête d'un organite au choix", () => {
  it("ne nomme aucun organite, avec les mots simples comme avec ceux de la science", () => {
    const quest = { target: 1, progress: 0, challenge: false, claimed: false };
    const quests = { day: 1, items: [{ ...quest, id: "upgradeStore" }] as const };
    const before = isScience();
    for (const isTrueName of [false, true]) {
      setScience(isTrueName);
      for (const [lang, asked] of [
        ["fr", "Améliorez l’organite de votre choix"],
        ["en", "Upgrade any organelle"],
      ] as const) {
        const html = renderToStaticMarkup(
          createElement(HeroTasks, {
            state: { ...state, quests },
            ...{ lang, taken: null, takes: 0, onClaim: () => null },
          }),
        );
        expect(html).toContain(`<strong>${asked}</strong>`);
      }
    }
    setScience(before);
  });
});

describe("le coffre d'une quête pris", () => {
  it("un coffre qui donne de l'énergie la montre et la dit", () => {
    const taken = { sugar: 0, bricks: 0, proteins: 0, energy: 4, boosts: 0 };
    for (const [lang, name] of [
      ["fr", "Énergie\u00A0: +2"],
      ["en", "Energy: +2"],
    ] as const) {
      const html = renderToStaticMarkup(
        createElement(HeroTasks, { state, lang, onClaim: () => null, taken, takes: 1 }),
      );
      const zone = html.slice(html.indexOf('role="status"'));
      expect(zone).toMatch(
        new RegExp(
          `aria-label="${name.replace("+", "\\+")}"[^>]*><span class="fact-part"><svg[^>]*data-icon="energy"`,
        ),
      );
      expect(zone).toMatch(/data-icon="energy".*<\/svg><span class="fact-text">\+2<\/span>/);
    }
  });

  it("deux coffres pareils de suite : le second est annoncé aussi", () => {
    const event = { type: "chestOpened", at: 0, index: 0, challenge: false, loot: { sugar: 80 } };
    let ok = true;
    const send = () => ({ ok, events: [event], error: "locked" }) as unknown as OrderResult;
    const view = mountLive(HeroesView, {
      state,
      lang: "fr",
      view: "chests",
      send,
      onScene: () => undefined,
      isHeld: false,
      onView: () => undefined,
    });
    const home = (): Home => {
      const found = (walk(view.tree()) as ReactElement<Home>[]).find((one) => one.props.onClaim);
      if (found === undefined) throw new Error("page d'arrivée absente");
      return found.props;
    };
    home().onClaim?.(0);
    const first = voice(home());
    home().onClaim?.(1);
    const second = voice(home());
    expect(first.said).not.toBeNull();
    expect(second.said).not.toBeNull();
    expect(second.said).not.toBe(first.said);
    expect([first.zone, second.zone]).toEqual([null, null]);
    ok = false;
    home().onClaim?.(2);
    expect(voice(home()).said).toBeNull();
  });
});

describe("la jauge d'une quête", () => {
  it("chaque jauge de quête a un nom pour les lecteurs d'écran : ce que la quête demande", () => {
    const html = renderToStaticMarkup(
      createElement(HeroTasks, { state, lang: "fr", onClaim: () => null, taken: null, takes: 0 }),
    );
    const names = [...html.matchAll(/role="progressbar" aria-label="([^"]+)"/g)].map(
      ([, name]) => name,
    );
    const asked = [...html.matchAll(/hero-task-text"><strong>([^<]+)</g)].map(([, text]) => text);
    expect(asked).toHaveLength(state.quests.items.length);
    expect(names).toEqual(asked);
  });
});

describe("depuis la fiche d'un héros, le chemin des coffres (G-38)", () => {
  it("depuis la fiche, Ouvrir vos coffres ferme la fiche et descend jusqu'aux coffres, à chaque appui", () => {
    const views: string[] = [];
    const scrolls: number[] = [];
    const props = (shown: HeroView) => ({
      state,
      lang: "fr" as const,
      view: shown,
      send: () => ({ ok: false, error: "locked" }) as const,
      onScene: () => undefined,
      isHeld: false,
      onView: (next: HeroView) => void views.push(next),
    });
    const view = mountLive(HeroesView, props("chests"));
    type Page = ReactElement<{
      readonly onOpenHero?: (hero: HeroId) => void;
      readonly onChestsShown?: () => void;
    }>;
    const page = (): Page => {
      const found = (walk(view.tree()) as Page[]).find(
        (one) => one.props.onOpenHero ?? one.props.onChestsShown,
      );
      if (found === undefined) throw new Error("page d'arrivée absente");
      return found;
    };
    const place = (tree: unknown): void => {
      const box = (
        walk(tree) as ReactElement<{ className?: string; ref?: RefObject<unknown> }>[]
      ).find((one) => one.props.className === "hero-chests-place");
      if (box?.props.ref) box.props.ref.current = { scrollIntoView: () => scrolls.push(1) };
    };
    const home = mountLive(page().type as (props: unknown) => unknown, page().props, place);
    expect(scrolls).toHaveLength(0);
    for (const press of [1, 2]) {
      view.set(props("collection"));
      page().props.onOpenHero?.("heros-limule");
      const sheet = propsOf(view.tree(), HeroSheet);
      expect(sheet).not.toBeNull();
      sheet?.onChests();
      expect(propsOf(view.tree(), HeroSheet)).toBeNull();
      view.set(props("chests"));
      home.set(page().props);
      expect(views).toHaveLength(press);
      expect(views.at(-1)).toBe("chests");
      expect(scrolls).toHaveLength(press);
      home.set(page().props);
      expect(scrolls).toHaveLength(press);
    }
  });
});
