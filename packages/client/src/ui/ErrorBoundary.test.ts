import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it } from "vitest";
import { takeCrashes } from "../game/crash";
import type { Lang } from "../game/text";
import { CrashScreen } from "./CrashScreen";
import { ErrorBoundary } from "./ErrorBoundary";

/**
 * Une exception pendant le rendu démontait toute l'application : page blanche. La barrière
 * la rattrape, note un code stable et propose de recharger (règles F-05, C-05).
 *
 * Le dépôt n'a pas d'outil pour monter un composant dans un faux navigateur. On joue donc ce
 * que React fait quand un enfant lève : il demande à la barrière son état d'erreur
 * (`getDerivedStateFromError`), la prévient (`componentDidCatch`), puis lui demande son rendu.
 * Ce rendu est ensuite écrit en HTML, comme le verrait le joueur. La barrière ne reçoit jamais
 * l'erreur elle-même : son message ne peut pas arriver à l'écran.
 */
function caught(lang: Lang): string {
  const boundary = new ErrorBoundary({
    fallback: createElement(CrashScreen, { lang }),
    children: createElement("p", null, "la cellule"),
  });
  boundary.state = ErrorBoundary.getDerivedStateFromError();
  boundary.componentDidCatch();
  return renderToStaticMarkup(boundary.render());
}

describe("la barrière d'erreur", () => {
  beforeEach(() => {
    takeCrashes();
  });

  it("sans erreur, montre ses enfants", () => {
    const html = renderToStaticMarkup(
      createElement(
        ErrorBoundary,
        { fallback: createElement(CrashScreen, { lang: "fr" }) },
        createElement("p", null, "la cellule"),
      ),
    );
    expect(html).toContain("la cellule");
    expect(html).not.toContain("Recharger");
  });

  it("un enfant qui lève : l'écran dit ce qui se passe et propose « Recharger »", () => {
    const html = caught("fr");
    expect(html).not.toContain("la cellule");
    expect(html).toContain("L’affichage s’est interrompu");
    expect(html).toContain(">Recharger</button>");
  });

  it("un seul bouton : recharger", () => {
    expect(caught("fr").match(/<button/g)).toHaveLength(1);
  });

  it("en anglais aussi", () => {
    expect(caught("en")).toContain(">Reload</button>");
  });

  it("note un code stable", () => {
    caught("fr");
    expect(takeCrashes()).toEqual(["rendu_casse"]);
  });

  it("note le code qu'on lui donne", () => {
    const boundary = new ErrorBoundary({
      fallback: null,
      code: "dessin_casse",
      children: null,
    });
    boundary.componentDidCatch();
    expect(takeCrashes()).toEqual(["dessin_casse"]);
  });
});
