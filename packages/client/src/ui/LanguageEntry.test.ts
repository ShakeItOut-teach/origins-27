import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Languages } from "../game/language";
import type { LanguageAsk } from "../game/language";
import { LanguageButton } from "./LanguageButton";
import { LanguageEntry } from "./LanguageEntry";

const SCREENS = { fiche: LanguageEntry, "saison close": LanguageButton };

function html(screen: keyof typeof SCREENS, lang: "fr" | "en", ask: LanguageAsk | null): string {
  const quiet = () => undefined;
  const value = { ask: () => ask, subscribe: () => quiet, again: quiet, forget: quiet };
  const entry = createElement(SCREENS[screen], { lang, onSwitchLang: quiet });
  return renderToStaticMarkup(createElement(Languages.Provider, { value }, entry));
}

const waiting = { to: "en", status: "waiting", tries: 0 } as const;
const failed = (tries: number) => ({ to: "en", status: "failed", tries }) as const;

describe.each(["fiche", "saison close"] as const)("changer de langue (%s)", (screen) => {
  it("sans demande, rien de plus à l'écran", () => {
    expect(html(screen, "fr", null)).not.toContain("-note");
    expect(html(screen, "fr", null)).toContain('aria-busy="false"');
  });

  it("l'attente se voit et se dit, dans la langue du moment", () => {
    expect(html(screen, "fr", waiting)).toContain("L’anglais arrive…");
    expect(html(screen, "fr", waiting)).toContain('aria-busy="true"');
    expect(html(screen, "en", { ...waiting, to: "fr" })).toContain("French is on its way…");
  });

  it("l'échec dit le chemin : réessayer, puis recharger", () => {
    expect(html(screen, "fr", failed(1))).toContain("touchez ici pour réessayer");
    expect(html(screen, "fr", failed(2))).toContain("touchez ici pour recharger la page");
    expect(html(screen, "en", failed(1))).toContain("tap here to try again");
    expect(html(screen, "en", failed(2))).toContain("tap here to reload the page");
  });
});
