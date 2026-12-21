import { createPlayer } from "@o27/core";
import type { Heroes, OrderResult } from "@o27/core";
import type { HeroId, Order } from "@o27/data";
import { createElement, isValidElement } from "react";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { heroName } from "../game/heroView";
import { fillText, translate } from "../game/text";
import { DevourPick, DevourPreview } from "./HeroDevour";

/**
 * Dévorer, seul ordre irréversible de l'onglet Héros (règle F-13, C-10) : choisir le dévoré
 * n'envoie rien ; l'aperçu dit ce qui sera perdu ; seule la confirmation envoie l'ordre, une fois.
 */
const EATER: HeroId = "heros-limule";
const EATEN: HeroId = "heros-ammonite";

function heroes(): Heroes {
  const base = createPlayer(7, 0, 1000).heroes;
  const owned = { level: 1, stars: 0, absorbed: 0 };
  return { ...base, owned: { [EATER]: owned, [EATEN]: owned } };
}

type Clickable = { readonly onClick: () => void };

/** Le bouton de ce `data-testid` dans l'arbre rendu par le composant (sans état). */
function button(node: ReactNode, testId: string): Clickable | null {
  if (Array.isArray(node)) {
    for (const child of node as ReactNode[]) {
      const found = button(child, testId);
      if (found) return found;
    }
    return null;
  }
  if (!isValidElement<{ children?: ReactNode; onClick?: () => void; "data-testid"?: string }>(node))
    return null;
  const { onClick } = node.props;
  if (node.type === "button" && node.props["data-testid"] === testId && onClick) return { onClick };
  return button(node.props.children, testId);
}

/** Un envoi qui note chaque ordre et rend la réponse donnée. */
function spy(ok: boolean) {
  const sent: Order[] = [];
  const send = (order: Order): OrderResult => {
    sent.push(order);
    return (ok ? { ok: true } : { ok: false, error: "noHero" }) as OrderResult;
  };
  return { sent, send };
}

describe("dévorer : le choix du dévoré n'envoie rien (F-13)", () => {
  it("toucher un héros de la liste ne fait que le choisir, sans confirmation dans la page", () => {
    const picked: HeroId[] = [];
    const props = {
      heroes: heroes(),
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
});

describe("dévorer : l'aperçu dit ce qui sera perdu, puis confirme (F-13)", () => {
  const preview = (send: (order: Order) => OrderResult, done: () => void) => ({
    heroes: heroes(),
    lang: "fr" as const,
    eater: EATER,
    eaten: EATEN,
    send,
    onDone: done,
    onOther: () => undefined,
  });

  it("l'avertissement nomme le dévoré, et le bouton de confirmation est là", () => {
    const html = renderToStaticMarkup(
      createElement(
        DevourPreview,
        preview(spy(true).send, () => undefined),
      ),
    );
    const warn = fillText(translate("fr", "hero.devourWarn"), { name: heroName("fr", EATEN) });
    expect(html).toContain(warn.replace(/'/g, "&#x27;"));
    expect(html).toContain('data-testid="hero-devour-confirm"');
  });

  it("confirmer envoie un seul ordre, et ne revient au héros que s'il est accepté", () => {
    for (const ok of [true, false]) {
      const { sent, send } = spy(ok);
      let done = 0;
      const tree = DevourPreview(preview(send, () => (done += 1)));
      button(tree, "hero-devour-confirm")?.onClick();
      expect(sent).toEqual([{ type: "devourHero", eater: EATER, eaten: EATEN }]);
      expect(done).toBe(ok ? 1 : 0);
    }
  });
});
