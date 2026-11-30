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
const shown = (why: "waiting" | "failed" | "crashed" | "map", lang: "fr" | "en" = "fr") =>
  renderToStaticMarkup(createElement(StillPlate, { why, lang, tap }));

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
  it("la planche fixe s'affiche avec « Recharger »", () => {
    const html = shown("crashed");
    expect(html).toContain("cellule.svg");
    expect(html).toContain(">Recharger</button>");
  });
});

describe("quand PixiJS ne peut pas dessiner la carte", () => {
  it("aucune cellule à la place de la carte : la légende seule le dit", () => {
    const html = renderToStaticMarkup(createElement(StillPlate, { why: "map", lang: "fr" }));
    expect(html).not.toContain("cellule.svg");
    expect(html).toContain("la carte ne peut pas s’animer ici");
  });
});
