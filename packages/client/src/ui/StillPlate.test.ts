import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { StillPlate } from "./StillPlate";

/**
 * Ce qui tient la place de la planche vivante. Règle n° 1 du jeu (F-03) : rien en avance. La
 * planche fixe montre une cellule complète, avec ses organites ; un débutant n'a qu'une
 * bactérie. Elle ne sert donc qu'en cas de panne, et sa légende ne dit pas que c'est la
 * cellule du joueur (F-05 : l'écran dit vrai).
 */
const tap = { label: "Votre cellule", onTap: () => undefined };
type Shown = "waiting" | "failed" | "crashed";
const shown = (kind: Shown, lang: "fr" | "en" = "fr") =>
  renderToStaticMarkup(createElement(StillPlate, { gap: { kind }, lang, tap }));
const missing = (tries: number) =>
  renderToStaticMarkup(
    createElement(StillPlate, {
      gap: { kind: "missing", tries, retry: () => undefined },
      lang: "fr",
      tap,
    }),
  );

describe("pendant l'attente de la planche vivante", () => {
  it("le champ du microscope reste vide : aucune planche avec organites", () => {
    expect(shown("waiting")).not.toContain("cellule.svg");
  });

  it("le disque se touche déjà : un toucher récolte", () => {
    expect(shown("waiting")).toContain('aria-label="Votre cellule"');
  });

  it("l'attente se dit", () => {
    expect(shown("waiting")).toContain("Planche en préparation…");
  });
});

describe("quand PixiJS ne peut pas dessiner la cellule", () => {
  it("la planche fixe s'affiche, et se touche", () => {
    const html = shown("failed");
    expect(html).toContain("cellule.svg");
    expect(html).toContain('aria-label="Votre cellule"');
  });

  it("la légende ne dit pas que c'est la cellule du joueur", () => {
    const html = shown("failed");
    expect(html).not.toContain("Votre cellule, en planche fixe");
    expect(html).toContain("Une cellule, en planche fixe");
    expect(shown("failed", "en")).toContain("A cell, as a still plate");
  });
});

describe("quand la planche vivante a levé une erreur", () => {
  it("le champ reste vide (pas d'organites en avance), avec le titre et « Recharger »", () => {
    const html = shown("crashed");
    expect(html).not.toContain("cellule.svg");
    expect(html).toContain("L’affichage s’est interrompu");
    expect(html).toContain(">Recharger</button>");
    expect(html).toContain('aria-label="Votre cellule"');
  });
});

describe("quand le morceau de la planche vivante ne se télécharge pas", () => {
  it("le champ reste vide et se touche toujours : un toucher récolte", () => {
    const html = missing(1);
    expect(html).not.toContain("cellule.svg");
    expect(html).toContain('aria-label="Votre cellule"');
  });

  it("le titre le dit, sans affirmer une cause qu'on ne connaît pas", () => {
    const html = missing(1);
    expect(html).toContain("Cette planche n’est pas arrivée");
    expect(html).not.toContain("ne peut pas s’animer");
    expect(html).not.toContain("connexion");
  });

  it("un seul bouton : « Réessayer », puis « Recharger » après une deuxième panne", () => {
    expect(missing(1)).toContain(">Réessayer</button>");
    expect(missing(1).match(/<button/g)).toHaveLength(2);
    expect(missing(2)).toContain(">Recharger</button>");
    expect(missing(2)).not.toContain("Réessayer");
  });
});

describe("quand PixiJS ne peut pas dessiner la carte", () => {
  it("aucune cellule à la place de la carte : la légende seule le dit", () => {
    const html = renderToStaticMarkup(
      createElement(StillPlate, { gap: { kind: "map" }, lang: "fr" }),
    );
    expect(html).not.toContain("cellule.svg");
    expect(html).toContain("la carte ne peut pas s’animer ici");
  });
});
