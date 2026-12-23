import { createElement } from "react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LexiconSheet } from "./LexiconSheet";
import type { OnDemand } from "./OnDemand";
import { LexiconSheet as LexiconOnDemand } from "./OnDemandViews";

const nothing = (): void => undefined;

describe("les mots du jeu, chargés à leur ouverture (F-15)", () => {
  it("le morceau ne vient pas : sa panne se ferme comme la fiche (F-05, F-12)", () => {
    const onClose = nothing;
    const node = LexiconOnDemand({ lang: "fr", onClose, onChoose: nothing }) as ReactElement<
      Parameters<typeof OnDemand>[0]
    >;
    expect(node.props.sheet).toBe(true);
    expect(node.props.onDismiss).toBe(onClose);
  });

  it("arrivés, ils montrent le choix des mots", () => {
    const html = renderToStaticMarkup(
      createElement(LexiconSheet, { lang: "fr", onClose: nothing, onChoose: nothing }),
    );
    expect(html).toContain('data-testid="terms-science"');
    expect(html).toContain('data-testid="terms-simple"');
  });
});
