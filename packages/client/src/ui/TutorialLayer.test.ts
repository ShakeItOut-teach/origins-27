import { createPlayer, describeCreature } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CellCanvas } from "../cell/CellCanvas";
import { cellScene } from "../cell/scene";

const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");

const css = disk.readFileSync(new URL("./TutorialLayer.css", import.meta.url), "utf8");

/** La cellule dessinée telle que le jeu la rend. */
function drawn(): string {
  const state = createPlayer(3, 0, 1000);
  const scene = cellScene(
    {
      seed: state.seed,
      organelles: state.organelles,
      construction: state.construction,
      research: state.research,
    },
    describeCreature(state),
  );
  return renderToStaticMarkup(
    createElement(CellCanvas, { scene, label: "Votre cellule", lang: "fr" }),
  );
}

describe("le cadre du tuto sur la cellule (C-04)", () => {
  it("vise le canevas de la cellule dessinée, qui existe bien", () => {
    // La règle du cadre vise une classe que le canevas rendu porte vraiment.
    const aimed = /\.([\w-]+)\[data-tuto-ring\] \{([^}]*)\}/.exec(css);
    expect(aimed).not.toBeNull();
    expect(drawn()).toMatch(new RegExp(`class="[^"]*\\b${aimed?.[1] ?? "?"}\\b`));
    // Le guide y a sa hauteur ; sa valeur exacte est un réglage de dessin, pas un comportement.
    expect(aimed?.[2]).toContain("--tuto-guide-top:");
    expect(css).toMatch(/\.lens \[data-tuto-ring\]:not\(\.lens-canvas\) \{/);
  });

  it("ne vise plus la gravure retirée", () => {
    expect(css).not.toContain(".cell-art");
  });
});

describe("le cadre des éléments montrés (ADR 0092, ADR 0241)", () => {
  const rule = (selector: string): string => {
    const at = css.indexOf(`\n${selector} {`);
    return at < 0 ? "" : css.slice(css.indexOf("{", at), css.indexOf("}", at));
  };
  const OUTLINE = [
    "outline: var(--tuto-line) double var(--tuto-ink);",
    "outline-offset: var(--tuto-offset);",
  ];

  it("au clavier, le focus se voit sur l'élément que montre le guide (F-11)", () => {
    const focused = rule("[data-tuto-ring][data-tuto-ring][data-tuto-ring]:focus-visible");
    expect(focused).toContain("--tuto-ink: var(--accent);");
    expect(focused).toContain("animation: none;");
  });

  it("les autres choix portent le même cadre que le premier, sans respirer", () => {
    const first = rule("[data-tuto-ring][data-tuto-ring][data-tuto-ring]");
    const others = rule("[data-tuto-also][data-tuto-also]:not(:focus-visible)");
    for (const line of OUTLINE) {
      expect(first).toContain(line);
      expect(others).toContain(line);
    }
    expect(first).toContain("animation: tuto-breath");
    expect(others).not.toContain("animation");
    expect(rule("[data-tuto-ring],\n[data-tuto-also]")).toMatch(
      /--tuto-ink: var\(--white\);\s*--tuto-line: 5px;\s*--tuto-offset: 2px;/,
    );
    expect(rule(".rival:is([data-tuto-ring], [data-tuto-also])")).toMatch(
      /--tuto-line: 4px;\s*--tuto-offset: -2px;/,
    );
    const row = rule(".rival:is([data-tuto-ring], [data-tuto-also])");
    expect(row).toContain("width: calc(100% + 2 * var(--space-1));");
    expect(row).toContain("margin-inline: calc(-1 * var(--space-1));");
    expect(row).toContain("padding-inline: var(--space-1);");
  });
});

describe("la carte « À savoir » (charte v3)", () => {
  it("un petit menu ouvert la cache aussi, comme une fenêtre (G-18)", () => {
    const covered = /body:has\(([^)]*)\) \.tuto-know \{\s*display: none;/.exec(css)?.[1] ?? "";
    expect(covered.split(",").map((one) => one.trim())).toEqual([".veil", '[role="menu"]']);
  });

  it("un panneau qui flotte, et ses boutons sont des sortes de la charte, pas des boutons refaits (G-10, G-47)", () => {
    const know = /\.tuto-know \{([^}]*)\}/.exec(css)?.[1] ?? "";
    expect(know).toContain("box-shadow: var(--float);");
    expect(know).toContain("border-radius: var(--radius);");
    expect(css).not.toMatch(/\.tuto-(got-it|skip) \{/);
  });

  it("son bouton ne prend que sa largeur : le texte garde le reste, sur un petit téléphone aussi", () => {
    expect(css).toMatch(/\.tuto-know \.button \{\s*min-width: 0;\s*\}/);
  });
});

describe("la bulle du tuto (charte v3)", () => {
  const block = (name: string): string =>
    new RegExp(`(?:^|\\n)\\.${name} \\{([^}]*)\\}`).exec(css)?.[1] ?? "";

  it("la bulle : l'objectif a l'interligne du texte (G-42)", () => {
    expect(block("tuto-goal")).toContain("line-height: 1.35;");
  });

  it("l'étiquette du tuto en capitales serrées, son compte en chiffres (G-39)", () => {
    expect(block("tuto-kicker")).toContain("font-family: var(--font-caps);");
    expect(block("tuto-marks")).toContain("font-family: var(--font-number);");
  });
});
