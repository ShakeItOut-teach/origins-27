import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GoMark } from "./GoMark";
import { SettingsEntries } from "./SettingsEntries";

/** Les flèches tapées au clavier (→ ← ⇄) cèdent la place aux chevrons au trait (G-03). */
describe("le chevron d'un lien", () => {
  it("aller, revenir, changer : une icône au trait, cachée aux lecteurs d'écran", () => {
    for (const to of ["next", "previous", "swap"] as const) {
      const html = renderToStaticMarkup(createElement(GoMark, { to }));
      expect(html).toContain(`data-icon="${to}"`);
      expect(html).toContain('aria-hidden="true"');
    }
  });

  it("les réglages n'ont plus de flèche tapée au clavier", () => {
    const html = renderToStaticMarkup(
      createElement(SettingsEntries, {
        lang: "fr",
        onSwitchLang: () => undefined,
        onWords: () => undefined,
      }),
    );
    expect(html).not.toMatch(/[→←⇄]/u);
    expect(html).toContain('data-icon="swap"');
    expect(html).toContain('data-icon="next"');
  });
});
