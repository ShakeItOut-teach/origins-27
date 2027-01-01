import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { liftOver } from "../game/useGuide";
import { GuideLine } from "./GuideLine";

it("une image suit le nom, entre parenthèses, et se tait au lecteur d'écran (ADR 0283)", () => {
  const text = "Produisez [l’ATP|sugar] en construisant [la Mitochondrie|mitochondrion].";
  const markup = renderToStaticMarkup(createElement(GuideLine, { text }));
  expect(markup).toContain("/organites/organite-mitochondrion.webp");
  expect(markup).toContain('data-icon="sugar"');
  const heard = markup.replace(/<span class="guide-sign" aria-hidden="true">.*?\)<\/span>/g, "");
  expect(heard.replace(/<[^>]+>/g, "")).toBe("Produisez l’ATP en construisant la Mitochondrie.");
});

it("« Continuer sans guide » monte au-dessus d'un bouton qu'il cacherait", () => {
  expect(liftOver(null, 850)).toBe(0);
  expect(liftOver({ top: 790, bottom: 845 }, 850)).toBe(0);
  expect(liftOver({ top: 200, bottom: 400 }, 850)).toBe(0);
  const lift = liftOver({ top: 700, bottom: 758 }, 850);
  expect(850 - lift).toBeLessThan(700);
});
