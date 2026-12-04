import { Fragment, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Outdated } from "../game/tooOld";
import type { Lang } from "../game/text";
import { CrashScreen } from "./CrashScreen";
import { OutdatedGate } from "./OutdatedGate";

/**
 * Un site devenu trop ancien pour le serveur (règle C-16, R-06) : le jeu laisse sa place à un
 * seul écran, qui dit ce qui se passe et propose « Recharger ». Écrit en HTML, comme le verrait
 * le joueur (le dépôt n'a pas de faux navigateur).
 */
function shown(outdated: boolean | null, lang: Lang): string {
  const state: Outdated | null =
    outdated === null ? null : { isOutdated: () => outdated, subscribe: () => () => undefined };
  return renderToStaticMarkup(
    createElement(OutdatedGate, {
      outdated: state,
      lang,
      children: createElement(
        Fragment,
        null,
        createElement("p", { "data-testid": "jeu" }, "la cellule"),
        createElement("button", { type: "button" }, "une fiche ouverte"),
      ),
    }),
  );
}

describe("la porte « nouvelle version »", () => {
  it("laisse le jeu tel quel tant que le site sait lire ce que le serveur envoie", () => {
    const html = shown(false, "fr");
    expect(html).toContain('data-testid="jeu"');
    expect(html).not.toContain('data-testid="outdated"');
  });

  it("sans serveur, le site n'est jamais trop ancien", () => {
    expect(shown(null, "fr")).toContain('data-testid="jeu"');
  });

  it("site trop ancien : le jeu n'est plus rendu, rien ne reste derrière l'écran", () => {
    const html = shown(true, "fr");
    expect(html).not.toContain("la cellule");
    expect(html).not.toContain("une fiche ouverte");
    // Un seul bouton, le seul geste possible.
    expect(html.match(/<button/g)).toHaveLength(1);
  });

  it("dit qu'une nouvelle version est arrivée et propose de recharger, en français", () => {
    const html = shown(true, "fr");
    expect(html).toContain('data-testid="outdated"');
    expect(html).toContain('role="alert"');
    expect(html).toContain("<h1");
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
