import { HERO_IDS } from "@o27/data";
import type { PlayerState } from "@o27/core";
import type * as React from "react";
import { createElement } from "react";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mayLive } from "../game/heroLife";
import { heroName, rarityName, rarityOf } from "../game/heroView";
import { mountLive } from "../game/liveHooks.fixture";
import { servingImage } from "../game/marchFacts";
import { DefenseView } from "./DefenseView";
import { Dialog } from "./Dialog";
import { GuardSheet } from "./GuardSheet";
import { HeroFigure } from "./HeroFigure";
import { HeroStrip } from "./HeroStrip";
import { HeroTeam } from "./HeroTeam";
import { MarchSheet } from "./MarchSheet";
import { SendSheet } from "./SendSheet";
import { propsOf } from "./heldHooks.fixture";
import { growing, grown } from "./heroGrowth.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readdirSync: (path: URL) => string[];
        statSync: (path: URL) => { size: number };
      };
    };
  }
).process.getBuiltinModule("node:fs");
const idle = (): void => undefined;
const MOVING = "/heros/anime/heros-limule.webp";
const LIMULE = "heros-limule";
const AMMONITE = "heros-ammonite";
const OWNED = { [LIMULE]: grown(1), [AMMONITE]: grown(1) } as const;
const played = (custom = false): PlayerState => {
  const state = growing({ owned: OWNED });
  const heroes = { ...state.heroes, offense: custom ? null : LIMULE, defense: AMMONITE } as const;
  const troops = { ...state.troops, hunter: 40 };
  return { ...state, tier: 9, troops, heroes, marches: { ...state.marches, custom } };
};
const bare = (state: PlayerState): PlayerState => ({
  ...state,
  heroes: { ...state.heroes, defense: null },
});
const common = { lang: "fr", onOrder: () => true } as const;
const sheet = (state: PlayerState): string =>
  renderToStaticMarkup(createElement(MarchSheet, { ...common, state, march: 0, onClose: idle }));
const wall = (state: PlayerState): string =>
  renderToStaticMarkup(
    createElement(DefenseView, { ...common, state, incoming: null, onChests: idle }),
  );
const team = (state: PlayerState): string =>
  renderToStaticMarkup(
    createElement(HeroTeam, { ...common, state, onCollection: idle, help: null }),
  );

const TIKTAALIK = "heros-tiktaalik";
const drawn = (node: unknown): string =>
  renderToStaticMarkup(createElement("div", null, node as ReactNode));
const setting = () => {
  const state = played();
  const owned = { ...OWNED, [TIKTAALIK]: grown(1) };
  const live = mountLive(MarchSheet, {
    ...{ ...common, march: 0, onClose: idle },
    state: { ...state, heroes: { ...state.heroes, owned } },
  });
  return {
    lead: (hero: typeof TIKTAALIK | typeof LIMULE | null) =>
      propsOf(live.tree(), HeroStrip)?.onLead?.(hero),
    figure: () => drawn(propsOf(live.tree(), SendSheet)?.figure),
    facts: () => drawn(propsOf(live.tree(), SendSheet)?.facts),
  };
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("un héros obtenu et utilisé bouge (demande du 01/01/2027)", () => {
  it("il mène une marche ou garde la Paroi : il bouge ; sinon il reste fixe", () => {
    const moves = (state: PlayerState) =>
      HERO_IDS.filter((hero) => servingImage("fr", state, hero) !== null);
    expect(moves(played())).toEqual([AMMONITE, LIMULE]);
    expect(moves(played(true))).toEqual([AMMONITE]);
    expect(moves(bare(played(true)))).toEqual([]);
    expect(servingImage("fr", played(), LIMULE)).toBe(MOVING);
  });

  it("en grand dans le réglage de sa marche et à la Paroi, la gravure fixe dessous", () => {
    for (const [html, hero] of [
      [sheet(played()), LIMULE],
      [wall(played()), AMMONITE],
    ] as const) {
      expect(html.split("/heros/anime/")).toHaveLength(2);
      expect(html).toContain(`/heros/anime/${hero}.webp`);
      expect(html).toContain(`src="/heros/${hero}.webp"`);
    }
    expect(wall(bare(played()))).not.toContain("/heros/anime/");
  });

  it("un héros seulement essayé dans le réglage d'une marche reste fixe", () => {
    const march = setting();
    expect(march.figure()).toContain(MOVING);
    march.lead(TIKTAALIK);
    expect(march.figure()).not.toContain("/heros/anime/");
    expect(march.figure()).toContain(`src="/heros/${TIKTAALIK}.webp"`);
    march.lead(LIMULE);
    expect(march.figure()).toContain(MOVING);
  });

  it("la rareté du héros en place est écrite, à la Paroi et dans le réglage d'une marche (G-57)", () => {
    expect(wall(played())).toContain(`hero-rarity-tag">${rarityName("fr", rarityOf(AMMONITE))}<`);
    const march = setting();
    for (const hero of [LIMULE, TIKTAALIK] as const) {
      march.lead(hero);
      const rarity = rarityName("fr", rarityOf(hero));
      expect(march.facts()).toContain(`>${heroName("fr", hero)}, ${rarity}<`);
    }
    march.lead(null);
    expect(march.facts()).toContain('class="send-note send-empty" data-testid="march-hero"></');
  });

  it("la fiche des cellules placées arrête le héros de la Paroi (F-16)", () => {
    vi.stubGlobal("window", { visualViewport: null });
    vi.stubGlobal("document", {});
    const figure = { hero: AMMONITE, moving: `/heros/anime/${AMMONITE}.webp` } as const;
    const place = mountLive(HeroFigure, { ...figure, stage: "place" });
    const sheetOne = mountLive(HeroFigure, { ...figure, stage: "sheet" });
    const moves = () => [place, sheetOne].map((one) => drawn(one.tree()).includes("/heros/anime/"));
    const guard = mountLive(GuardSheet, { ...common, state: played(), onClose: idle });
    const sending = propsOf(guard.tree(), SendSheet);
    if (sending === null) throw new Error("fiche attendue");
    const inside = propsOf(mountLive(SendSheet, sending).tree(), Dialog);
    if (inside === null) throw new Error("dialogue attendu");
    const beside = mountLive(Dialog, { ...inside, modal: false });
    expect(moves()).toEqual([true, true]);
    beside.unmount();
    const open = mountLive(Dialog, inside);
    expect(moves()).toEqual([false, true]);
    open.unmount();
    expect(moves()).toEqual([true, true]);
  });

  it("les lignes de marche gardent un petit portrait fixe", () => {
    const html = team(played());
    expect(html).toContain("heros-limule");
    expect(html).not.toContain("/heros/anime/");
  });

  it("« réduire les animations » : la gravure fixe seule", () => {
    vi.stubGlobal("matchMedia", () => ({
      matches: true,
      addEventListener: idle,
      removeEventListener: idle,
    }));
    const html = sheet(played());
    expect(html).toContain('src="/heros/heros-limule.webp"');
    expect(html).not.toContain("/heros/anime/");
  });

  it("sous une fiche ouverte, les places s'arrêtent ; la fiche, elle, bouge", () => {
    expect(mayLive("place", false, false)).toBe(true);
    expect(mayLive("place", true, false)).toBe(false);
    expect(mayLive("sheet", true, false)).toBe(true);
    expect(mayLive("sheet", true, true)).toBe(false);
  });

  it("chaque héros a son image animée, sans intruse, et pèse moins de 600 Ko", () => {
    const folder = new URL("../../public/heros/anime/", import.meta.url);
    const files = disk.readdirSync(folder);
    expect(files.sort()).toEqual(HERO_IDS.map((hero) => `${hero}.webp`).sort());
    for (const file of files)
      expect(disk.statSync(new URL(file, folder)).size).toBeLessThan(600 * 1024);
  });
});
