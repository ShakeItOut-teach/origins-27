import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Languages } from "../game/language";
import type { LanguageAsk } from "../game/language";
import { LanguageEntry } from "./LanguageEntry";

function html(lang: "fr" | "en", ask: LanguageAsk | null): string {
  const quiet = () => undefined;
  const value = { ask: () => ask, subscribe: () => quiet, again: quiet, forget: quiet };
  const entry = createElement(LanguageEntry, { lang, onSwitchLang: quiet });
  return renderToStaticMarkup(createElement(Languages.Provider, { value }, entry));
}

const waiting = { to: "en", status: "waiting", tries: 0 } as const;
const failed = (tries: number) => ({ to: "en", status: "failed", tries }) as const;

describe("changer de langue, dans « Ma partie »", () => {
  it("sans demande, rien de plus à l'écran", () => {
    expect(html("fr", null)).not.toContain("menu-lang-note");
    expect(html("fr", null)).toContain('aria-busy="false"');
  });

  it("l'attente se voit et se dit, dans la langue du moment", () => {
    expect(html("fr", waiting)).toContain("L’anglais arrive…");
    expect(html("fr", waiting)).toContain('aria-busy="true"');
    expect(html("en", { ...waiting, to: "fr" })).toContain("French is on its way…");
  });

  it("l'échec dit le chemin : réessayer, puis recharger", () => {
    expect(html("fr", failed(1))).toContain(">Réessayer</span>");
    expect(html("fr", failed(2))).toContain(">Recharger</span>");
    expect(html("en", failed(1))).toContain(">Try again</span>");
    expect(html("en", failed(2))).toContain(">Reload</span>");
    for (const tries of [1, 2])
      for (const lang of ["fr", "en"] as const)
        expect(html(lang, failed(tries))).not.toMatch(/touchez ici|tap here/);
  });

  it("l'échec alerte, l'attente non", () => {
    for (const tries of [1, 2]) expect(html("fr", failed(tries))).toContain("is-failed");
    for (const ask of [waiting, null]) expect(html("fr", ask)).not.toContain("is-failed");
  });
});
