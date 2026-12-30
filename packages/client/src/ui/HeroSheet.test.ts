import type { PlayerState } from "@o27/core";
import { newHeroes } from "@o27/core";
import type { HeroId, Order } from "@o27/data";
import type * as React from "react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { startBackKey } from "../game/backKey";
import { phone } from "../game/backKey.fixture";
import { mountLive } from "../game/liveHooks.fixture";
import { reducedMotion } from "../game/motion";
import { readTokens } from "../game/tokenSheet.fixture";
import { DevourPick, DevourPreview } from "./HeroDevour";
import { FightEssences } from "./FightEssences";
import { IconLegend } from "./IconLegend";
import { HatchParty } from "./HatchParty";
import { HeroOverview } from "./HeroOverview";
import { HeroSheet } from "./HeroSheet";
import { HeroStarUp } from "./HeroStarUp";
import { propsOf, walk } from "./heldHooks.fixture";
import { growing, grown, spy } from "./heroGrowth.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});
vi.mock("../game/tokens", async (original) => ({
  ...(await original<object>()),
  tokenMs: (name: string) => readTokens().seconds(name) * 1000,
}));
vi.mock("../game/motion", () => ({ reducedMotion: vi.fn(() => false) }));

const ms = (name: string): number => readTokens().seconds(name) * 1000;
const EATER: HeroId = "heros-mosasaure";
const EATEN: HeroId = "heros-ammonite";

const nothing = (): void => undefined;
const cells = { ...newHeroes().cells, [EATER]: 9999 };
const owning = (eater: number, eaten: number, stars = 0): PlayerState =>
  growing({ cells, amber: 9999, owned: { [EATER]: grown(eater, stars), [EATEN]: grown(eaten) } });

type Shown = ReactElement<{ readonly children: (id: string) => unknown }>;
type Body = ReactElement<{ readonly step?: unknown; readonly onSaid?: unknown }>;
interface Clicks {
  readonly className?: string;
  readonly onClick: () => void;
}

function sheet(state: PlayerState) {
  const { sent, send } = spy(true);
  const props = { lang: "fr" as const, hero: EATER, send, onClose: nothing, onChests: nothing };
  const held = mountLive(HeroSheet, { ...props, state });
  const inside = (): unknown => (held.tree() as Shown).props.children("titre");
  const step = (): unknown => {
    const body = (walk(inside()) as Body[]).find((one) => one.props.onSaid !== undefined);
    if (body === undefined) throw new Error("étape attendue");
    return (body.type as (props: unknown) => unknown)(body.props);
  };
  return {
    sent,
    become: (next: PlayerState) => {
      held.set({ ...props, state: next });
    },
    lead: () => propsOf(inside(), IconLegend)?.lead,
    hero: () => propsOf(step(), HeroOverview),
    pick: () => propsOf(step(), DevourPick),
    preview: () => propsOf(step(), DevourPreview),
    back: () => {
      const buttons = walk(inside()) as ReactElement<Clicks>[];
      buttons.find(({ props: one }) => one.className?.includes("hero-back"))?.props.onClick();
    },
  };
}

function atPreview() {
  const shown = sheet(owning(4, 7));
  shown.hero()?.onDevour();
  shown.pick()?.onPick(EATEN);
  expect(shown.preview()?.ready()).toBe(false);
  vi.advanceTimersByTime(ms("--dur-appear"));
  expect(shown.preview()?.ready()).toBe(true);
  return shown;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("localStorage", { getItem: () => null, setItem: nothing });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.mocked(reducedMotion).mockReturnValue(false);
});

describe("la fiche garde le joueur d'un double appui (ADR 0173)", () => {
  it("un double appui sur Dévorer ne prend pas d'étoile", () => {
    const shown = atPreview();
    shown.preview()?.onDone(6);
    expect(shown.hero()?.ready()).toBe(false);
    vi.advanceTimersByTime(ms("--dur-appear"));
    expect(shown.hero()?.ready()).toBe(true);
  });

  it("devant l'aperçu du héros dévoré, le retour revient au choix, puis à la fiche, sans rien dévorer (ADR 0269)", () => {
    const device = phone([], true, startBackKey);
    device.touch();
    const shown = atPreview();
    device.back();
    expect(shown.preview()).toBeNull();
    expect(shown.pick()).not.toBeNull();
    device.back();
    expect(shown.hero()).not.toBeNull();
    expect(shown.sent).toEqual([]);
  });

  it("à l'ouverture de la fiche aussi, le premier appui attend qu'elle soit posée", () => {
    const shown = sheet(owning(4, 7));
    expect(shown.hero()?.ready()).toBe(false);
    vi.advanceTimersByTime(ms("--dur-appear"));
    expect(shown.hero()?.ready()).toBe(true);
  });

  it("une seconde étoile se prend sans attendre la fin de la fête, avec et sans mouvement réduit", () => {
    for (const calm of [false, true]) {
      vi.mocked(reducedMotion).mockReturnValue(calm);
      const shown = sheet(owning(4, 7));
      vi.advanceTimersByTime(ms("--dur-appear"));
      const press = (): void => {
        const props = shown.hero();
        if (props === null) throw new Error("fiche attendue");
        const star = propsOf(mountLive(HeroOverview, props).tree(), HeroStarUp);
        if (star === null) throw new Error("étoile attendue");
        const buttons = walk(HeroStarUp(star)) as ReactElement<Clicks>[];
        buttons.find((one) => one.type === "button")?.props.onClick();
      };
      const order: Order = { type: "starUpHero", hero: EATER };
      press();
      expect(shown.sent).toEqual([order]);
      shown.become(owning(4, 7, 1));
      vi.advanceTimersByTime(100);
      press();
      expect(shown.sent).toEqual([order]);
      vi.advanceTimersByTime(300);
      press();
      expect(shown.sent).toEqual([order, order]);
    }
  });
});

describe("le « ? » d'un héros (ADR 0256)", () => {
  it("commence par ce qu'on gagne à le suivre, et seulement sur sa fiche", () => {
    const shown = sheet(owning(4, 7));
    expect((shown.lead() as Body | null)?.type).toBe(FightEssences);
    shown.hero()?.onDevour();
    expect(shown.lead()).toBe(false);
  });
});

describe("les étapes d'un repas", () => {
  it("revenir du choix sans repas ne rejoue pas le niveau gagné", () => {
    const shown = atPreview();
    shown.preview()?.onDone(6);
    expect(shown.hero()?.fed).toBe(true);
    shown.hero()?.onDevour();
    shown.back();
    expect(shown.hero()?.fed).toBe(false);
  });

  it("un aperçu dont le repas devient impossible revient au choix, et n'y retourne pas seul", () => {
    const shown = atPreview();
    shown.become(owning(4, 1));
    expect(shown.preview()).toBeNull();
    expect(shown.pick()).not.toBeNull();
    shown.become(owning(4, 7));
    expect(shown.pick()).not.toBeNull();
  });
});

describe("la fête d'une étoile", () => {
  it("deux étoiles de suite, deux fêtes entières", () => {
    const shown = sheet(owning(4, 7));
    const props = shown.hero();
    if (props === null) throw new Error("fiche attendue");
    const held = mountLive(HeroOverview, props);
    const party = () => walk(held.tree()).find((one) => one.type === HatchParty);
    const star = () => propsOf(held.tree(), HeroStarUp)?.onStar();
    expect(party()).toBeUndefined();
    star();
    const first = party()?.key;
    vi.advanceTimersByTime(ms("--dur-party-again") / 2);
    star();
    expect(party()?.key).not.toBe(first);
    vi.advanceTimersByTime(ms("--dur-party-again") - 1);
    expect(party()).toBeDefined();
    vi.advanceTimersByTime(1);
    expect(party()).toBeUndefined();
  });
});
