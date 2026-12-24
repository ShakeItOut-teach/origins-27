import { starUpCost } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { HEROES } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { translate } from "../game/text";
import { HeroStarUp } from "./HeroStarUp";
import { button, grown, rich, spy } from "./heroGrowth.fixture";

const HERO = "heros-limule";
const cost = starUpCost(HERO, grown(1));
if (cost === null) throw new Error("une étoile attendue");

const props = (state: PlayerState, ok = true) => {
  const { sent, send } = spy(ok);
  const said: string[] = [];
  return {
    sent,
    said,
    shown: {
      state,
      lang: "fr" as const,
      hero: HERO,
      send,
      ready: () => true,
      onStar: () => said.push("étoile"),
      onChests: () => said.push("coffres"),
    },
  } as const;
};
const html = (state: PlayerState): string =>
  renderToStaticMarkup(createElement(HeroStarUp, props(state).shown));

describe("ajouter une étoile (ADR 0173)", () => {
  it("quand tout y est : le bouton est allumé, rien ne manque", () => {
    const shown = html(rich(HERO, grown(1), cost.cells, cost.amber));
    expect(shown).not.toContain("disabled");
    expect(shown).not.toContain("hero-star-short");
    expect(shown.split("is-full")).toHaveLength(3);
  });

  it("quand il manque des essences ou de l'ambre : le bouton est éteint, et dit où en trouver", () => {
    for (const [cells, amber] of [
      [cost.cells - 1, cost.amber],
      [cost.cells, cost.amber - 1],
    ] as const) {
      const shown = html(rich(HERO, grown(1), cells, amber));
      expect(shown).toContain("disabled");
      expect(shown).toContain(translate("fr", "missing.title"));
      expect(shown).toContain(translate("fr", "hero.starWhere"));
      expect(shown).toContain(translate("fr", "hero.toChests"));
    }
  });

  it("un appui envoie un ordre, et la fête ne vient que s'il est accepté", () => {
    for (const ok of [true, false]) {
      const { sent, said, shown } = props(rich(HERO, grown(1), cost.cells, cost.amber), ok);
      button(HeroStarUp(shown), "hero-star-up")?.onClick();
      expect(sent).toEqual([{ type: "starUpHero", hero: HERO }]);
      expect(said).toEqual(ok ? ["étoile"] : []);
    }
  });

  it("un double appui n'achète qu'une étoile : pendant la fête, le bouton attend", () => {
    const { sent, said, shown } = props(rich(HERO, grown(1), 999, 9999));
    button(HeroStarUp({ ...shown, ready: () => false }), "hero-star-up")?.onClick();
    expect([sent, said]).toEqual([[], []]);
  });

  it("à cinq étoiles : l'écran le dit, sans bouton, sans jauge ni essences", () => {
    const shown = html(rich(HERO, grown(9, HEROES.maxStars), 999, 9999));
    expect(shown).toContain(translate("fr", "hero.starsMax"));
    expect(shown).not.toMatch(/<button|progressbar|heroCells|amber/);
  });
});
