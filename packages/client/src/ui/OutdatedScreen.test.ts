import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Outdated } from "../game/tooOld";
import type { Lang } from "../game/text";
import { CrashScreen } from "./CrashScreen";
import { OutdatedScreen } from "./OutdatedScreen";

/**
 * L'écran d'un site devenu trop ancien pour le serveur (règle C-16, R-06) : ce qui se passe,
 * que la partie est gardée, et un seul geste, « Recharger ». Écrit en HTML, comme le verrait
 * le joueur (le dépôt n'a pas de faux navigateur).
 */
function shown(outdated: boolean, lang: Lang): string {
  const state: Outdated = { isOutdated: () => outdated, subscribe: () => () => undefined };
  return renderToStaticMarkup(createElement(OutdatedScreen, { outdated: state, lang }));
}

describe("l'écran « nouvelle version »", () => {
  it("n'existe pas tant que le site sait lire ce que le serveur envoie", () => {
    expect(shown(false, "fr")).toBe("");
  });

  it("dit qu'une nouvelle version est arrivée et propose de recharger, en français", () => {
    const html = shown(true, "fr");
    expect(html).toContain('data-testid="outdated"');
    expect(html).toContain('role="alert"');
    expect(html).toContain("Une nouvelle version du jeu est arrivée");
    expect(html).toContain("Votre partie est gardée.");
    expect(html).toContain(">Recharger</button>");
  });

  it("et en anglais", () => {
    const html = shown(true, "en");
    expect(html).toContain("A new version of the game is here");
    expect(html).toContain(">Reload</button>");
  });

  it("la barrière d'erreur garde ses propres mots", () => {
    const html = renderToStaticMarkup(createElement(CrashScreen, { lang: "fr" }));
    expect(html).toContain('data-testid="crash"');
    expect(html).toContain("L’affichage s’est interrompu");
    expect(html).not.toContain("nouvelle version");
  });
});
