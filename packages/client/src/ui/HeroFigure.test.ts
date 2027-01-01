import { HERO_IDS } from "@o27/data";
import type { HeroId } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mayLive } from "../game/heroLife";
import { MOVING_HEROES, heroMovingImage } from "../game/heroView";
import { HeroTeam } from "./HeroTeam";
import { growing, grown } from "./heroGrowth.fixture";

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
const limule = { "heros-limule": grown(1) } as const;
const led = (hero: HeroId | null) => ({ ...growing({ owned: limule }).heroes, offense: hero });

const team = (hero: HeroId | null): string =>
  renderToStaticMarkup(
    createElement(HeroTeam, {
      state: { ...growing({ owned: limule }), heroes: led(hero) },
      lang: "fr",
      onOpenHero: idle,
      onCollection: idle,
      onChests: idle,
      onOrder: () => true,
      help: null,
    }),
  );

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("un héros obtenu et en place bouge (demande du 01/01/2027)", () => {
  it("obtenu et en place : animé, la gravure fixe dessous ; sinon fixe", () => {
    expect(heroMovingImage(led("heros-limule"), "heros-limule")).toBe(MOVING);
    expect(heroMovingImage(led(null), "heros-limule")).toBeNull();
    const missing = { ...led("heros-limule"), owned: {} };
    expect(heroMovingImage(missing, "heros-limule")).toBeNull();
    const html = team("heros-limule");
    expect(html).toContain(MOVING);
    expect(html).toContain('src="/heros/heros-limule.webp"');
    expect(team(null)).not.toContain("/heros/anime/");
  });

  it("un héros sans image animée reste fixe", () => {
    const hero = HERO_IDS.find((id) => !MOVING_HEROES.includes(id)) ?? "heros-megalodon";
    const heroes = { ...led(hero), owned: { [hero]: grown(1) } };
    expect(heroMovingImage(heroes, hero)).toBeNull();
  });

  it("« réduire les animations » : la gravure fixe seule", () => {
    vi.stubGlobal("matchMedia", () => ({
      matches: true,
      addEventListener: idle,
      removeEventListener: idle,
    }));
    const html = team("heros-limule");
    expect(html).toContain('src="/heros/heros-limule.webp"');
    expect(html).not.toContain("/heros/anime/");
  });

  it("sous une fiche ouverte, les places s'arrêtent ; la fiche, elle, bouge", () => {
    expect(mayLive("place", false, false)).toBe(true);
    expect(mayLive("place", true, false)).toBe(false);
    expect(mayLive("sheet", true, false)).toBe(true);
    expect(mayLive("sheet", true, true)).toBe(false);
  });

  it("chaque image animée existe, sans intruse, et pèse moins de 600 Ko", () => {
    const folder = new URL("../../public/heros/anime/", import.meta.url);
    const files = disk.readdirSync(folder);
    expect(files.sort()).toEqual(MOVING_HEROES.map((hero) => `${hero}.webp`).sort());
    for (const file of files)
      expect(disk.statSync(new URL(file, folder)).size).toBeLessThan(600 * 1024);
  });
});
