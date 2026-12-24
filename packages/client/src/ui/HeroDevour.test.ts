import type { OrderResult, PlayerState } from "@o27/core";
import type { HeroId, Order } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { heroName } from "../game/heroView";
import { fillText, translate } from "../game/text";
import { DevourPick, DevourPreview } from "./HeroDevour";
import { button, growing, grown, spy } from "./heroGrowth.fixture";

const EATER: HeroId = "heros-mosasaure";
const EATEN: HeroId = "heros-ammonite";

function devouring(stars = 1): PlayerState {
  return growing({
    owned: { [EATER]: grown(4, 0, 9), [EATEN]: grown(7, stars, 5), "heros-limule": grown(1) },
  });
}

describe("dévorer : le choix du dévoré n'envoie rien (F-13)", () => {
  it("toucher un héros de la liste ne fait que le choisir, sans confirmation dans la page", () => {
    const picked: HeroId[] = [];
    const props = {
      state: devouring(),
      lang: "fr" as const,
      eater: EATER,
      onPick: (h: HeroId) => picked.push(h),
    };
    const html = renderToStaticMarkup(createElement(DevourPick, props));
    expect(html).toContain(`data-testid="hero-prey-${EATEN}"`);
    expect(html).not.toContain('data-testid="hero-devour-confirm"');
    button(DevourPick(props), `hero-prey-${EATEN}`)?.onClick();
    expect(picked).toEqual([EATEN]);
  });

  it("un héros refusé reste dans la liste, dit pourquoi, et ne se touche pas", () => {
    const props = {
      state: devouring(),
      lang: "fr" as const,
      eater: EATER,
      onPick: () => undefined,
    };
    const html = renderToStaticMarkup(createElement(DevourPick, props));
    const off = html.slice(html.indexOf('data-testid="hero-prey-off-heros-limule"'));
    expect(off).toContain("À partir du niveau 3");
    expect(off).not.toContain("<button");
  });
});

describe("dévorer : l'aperçu dit ce qui sera perdu, puis confirme (F-13)", () => {
  const preview = (
    send: (order: Order) => OrderResult,
    done: (level: number) => void,
    stars = 1,
  ) => ({
    state: devouring(stars),
    lang: "fr" as const,
    eater: EATER,
    eaten: EATEN,
    send,
    ready: () => true,
    onDone: done,
  });

  it("l'avertissement nomme le dévoré, et le bouton de confirmation est là", () => {
    const html = renderToStaticMarkup(
      createElement(
        DevourPreview,
        preview(spy(true).send, () => undefined),
      ),
    );
    const warn = fillText(translate("fr", "hero.devourWarnStar"), {
      name: heroName("fr", EATEN),
      level: 1,
    });
    expect(html).toContain(warn.replace(/'/g, "&#x27;"));
    expect(html).toContain('data-testid="hero-devour-confirm"');
    const level = html.slice(html.indexOf('data-testid="hero-meal-level"'));
    expect(level).toMatch(/aria-label="7, puis 1".*?aria-label="4, puis 6"/);
  });

  it("un dévoré sans étoile : l'aperçu ne dit pas qu'il en perd une", () => {
    const props = preview(spy(true).send, () => undefined, 0);
    const html = renderToStaticMarkup(createElement(DevourPreview, props));
    expect(html).toContain("repart du niveau 1");
    expect(html).not.toContain("perd une étoile");
  });

  it("un dévoré sans place : l'aperçu ne parle pas de sa place", () => {
    for (const [lang, word] of [
      ["fr", "place"],
      ["en", "its place"],
    ] as const) {
      const props = { ...preview(spy(true).send, () => undefined), lang };
      expect(renderToStaticMarkup(createElement(DevourPreview, props))).not.toContain(word);
    }
  });

  it("un double appui sur le choix ne confirme pas : l'aperçu attend d'être posé", () => {
    const { sent, send } = spy(true);
    const props = { ...preview(send, () => undefined), ready: () => false };
    button(DevourPreview(props), "hero-devour-confirm")?.onClick();
    expect(sent).toEqual([]);
  });

  it("confirmer envoie un seul ordre, et ne revient au héros que s'il est accepté", () => {
    for (const ok of [true, false]) {
      const { sent, send } = spy(ok);
      const done: number[] = [];
      const tree = DevourPreview(preview(send, (level) => done.push(level)));
      button(tree, "hero-devour-confirm")?.onClick();
      expect(sent).toEqual([{ type: "devourHero", eater: EATER, eaten: EATEN }]);
      expect(done).toEqual(ok ? [6] : []);
    }
  });
});
