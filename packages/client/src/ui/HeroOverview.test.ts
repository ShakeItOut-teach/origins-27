import { newHeroes } from "@o27/core";
import type { Heroes, PlayerState } from "@o27/core";
import { HEROES, HERO_IDS } from "@o27/data";
import type { HeroId } from "@o27/data";
import { createElement } from "react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { levelFact } from "../game/heroFacts";
import { sheetLegend } from "../game/heroGrowthLegend";
import { hunt, sent, troopPlayer } from "../game/sorties.fixture";
import { essences } from "../game/essences.fixture";
import { translate } from "../game/text";
import { HeroOverview } from "./HeroOverview";
import { HeroTable } from "./HeroTable";
import { walk } from "./heldHooks.fixture";
import { growing, grown, rich, spy } from "./heroGrowth.fixture";

const nothing = (): void => undefined;
const HERO = "heros-mosasaure";

const sheet = (state: PlayerState, hero: HeroId = HERO): string =>
  renderToStaticMarkup(
    createElement(HeroOverview, {
      state,
      lang: "fr",
      hero,
      send: spy(true).send,
      fed: false,
      ready: () => true,
      onSaid: nothing,
      onDevour: nothing,
      onChests: nothing,
    }),
  );

describe("la ligne « Dévorer » éteinte (G-38)", () => {
  const off = (state: PlayerState) => {
    let asked = 0;
    const row = HeroTable({
      state,
      lang: "fr",
      hero: HERO,
      onDevour: nothing,
      onChests: () => (asked += 1),
    });
    const links = walk(row).filter(({ type }) => type === "button") as ReactElement<{
      readonly onClick: () => void;
      readonly children: string;
    }>[];
    for (const { props } of links) props.onClick();
    return { asked, said: links.map(({ props }) => props.children) };
  };

  it("sans héros moins rare, la ligne Dévorer mène aux coffres", () => {
    const alone = rich(HERO, grown(1), 9999, 9999);
    expect(off(alone)).toEqual({ asked: 1, said: [translate("fr", "hero.toChests")] });
    const html = sheet({ ...alone, tier: HEROES.growTier });
    expect(html.slice(html.indexOf("hero-devour-off"))).toContain(translate("fr", "hero.toChests"));
  });

  it("un héros en route n'envoie pas aux coffres", () => {
    const heroes: Heroes = {
      ...newHeroes(),
      owned: { [HERO]: grown(9), ...COMPANY },
      offense: HERO,
    };
    const away = sent(troopPlayer({ heroes }), hunt(0));
    expect(sheet(away)).toContain("hero-devour-off");
    expect(off(away)).toEqual({ asked: 0, said: [] });
  });
});

const COMPANY = { "heros-ammonite": grown(7, 1), "heros-limule": grown(2) } as const;
const GROWTH = ["hero-experience", "hero-star", "hero-devour"];

describe("la fiche d'un héros qui grandit (ADR 0173)", () => {
  it("montre son expérience en jauge, et aucun bouton pour monter de niveau", () => {
    const html = sheet(rich(HERO, grown(1, 0, 1234), 0, 9999));
    expect(html).toMatch(/aria-label="Expérience.: 1.234 sur/);
    expect(html).toContain(`aria-valuenow="1234"`);
    expect(html).not.toContain("hero-level-up");
  });

  it("au niveau le plus haut : le dit, sans jauge d'expérience ni repas", () => {
    const owned = { [HERO]: grown(HEROES.maxLevel), ...COMPANY };
    const html = sheet(growing({ owned }));
    expect(html).toContain(translate("fr", "hero.levelMax"));
    expect(html).not.toContain("hero-experience-gauge");
    expect(html).not.toContain("hero-devour");
  });

  it("avant le palier qui l'ouvre, rien de sa croissance n'existe à l'écran (F-03)", () => {
    const state = growing({ owned: { [HERO]: grown(1), ...COMPANY } }, HEROES.growTier - 1);
    for (const id of GROWTH) expect(sheet(state)).not.toContain(`data-testid="${id}`);
    const highest = levelFact("fr", 1, HEROES.maxLevel).label;
    for (const part of ['class="hero-stars"', highest]) {
      expect(sheet(state)).not.toContain(part);
      expect(sheet({ ...state, tier: HEROES.growTier })).toContain(part);
    }
    const open = { ...state, tier: HEROES.growTier };
    for (const id of GROWTH) expect(sheet(open)).toContain(`data-testid="${id}`);
  });
});

describe("la légende de la fiche nomme ce que la fiche montre, et rien d'autre (G-60)", () => {
  const cells = { ...newHeroes().cells, [HERO]: 5 };
  const cases: Readonly<Record<string, PlayerState>> = {
    "au palier 3": growing({ owned: { [HERO]: grown(1), ...COMPANY } }, 3),
    "au palier 4": growing({ cells, owned: { [HERO]: grown(1), ...COMPANY } }, 4),
    "en place, bien avancé": growing({
      cells,
      offense: HERO,
      owned: { [HERO]: grown(14, 1), ...COMPANY },
    }),
    "sans repas possible": growing({ owned: { [HERO]: grown(14, 1) } }),
    "suivi, sans place": growing({
      essences: essences({ followed: HERO }),
      owned: { [HERO]: grown(14, 1), ...COMPANY },
    }),
    "suivi, pas encore trouvé": growing({
      essences: essences({ followed: HERO }),
      owned: { ...COMPANY },
    }),
    "suivi, toutes ses étoiles": growing({
      essences: essences({ followed: HERO }),
      owned: { [HERO]: grown(HEROES.maxLevel, HEROES.maxStars), ...COMPANY },
    }),
    "niveau et étoiles au plus haut": growing({
      owned: { [HERO]: grown(HEROES.maxLevel, HEROES.maxStars), ...COMPANY },
    }),
  };

  const HEAD = ["attack"];

  it.each(Object.entries(cases))("%s", (_, state) => {
    const html = sheet(state);
    const lines = [...html.matchAll(/data-icon="(\w+)"/g)].map(([, icon]) => icon ?? "");
    const sides = [...html.matchAll(/side-shape is-(\w+)/g)].map(
      ([, side]) => `side-${side ?? ""}`,
    );
    const buttons = ["next", "chest"];
    const shown = new Set([...lines, ...sides].filter((icon) => !buttons.includes(icon)));
    const named = sheetLegend("fr", state, HERO, "hero", null).map(({ id }) => id);
    expect(new Set(named.filter((id) => id !== "level"))).toEqual(new Set([...shown, ...HEAD]));
  });

  it("chaque héros a une fiche sans texte manquant", () => {
    for (const hero of HERO_IDS) {
      const html = sheet(growing({ owned: { [hero]: grown(3) } }), hero);
      expect(html, hero).not.toMatch(/undefined|\{\w+\}|NaN/);
    }
  });
});
