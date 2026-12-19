import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { TutorialGuide } from "./TutorialGuide";

/** Les feuilles de style telles qu'elles sont écrites (les tests ne chargent pas le CSS). */
const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");

const sheet = (path: string) => disk.readFileSync(new URL(path, import.meta.url), "utf8");

/** Le bloc `:root` des jetons. */
const root = () => /:root\s*\{([\s\S]*?)\n\}/.exec(sheet("../theme/tokens.css"))?.[1] ?? "";

/** Le corps d'une règle d'animation. */
const keyframes = (name: string) =>
  new RegExp(`@keyframes ${name} \\{([\\s\\S]*?)\\n\\}`).exec(
    sheet("./TutorialGuideArt.css"),
  )?.[1] ?? "";

describe("le guide du tuto (ADR 0137)", () => {
  it("rien à l'écran tant que personne ne l'a touché", () => {
    expect(renderToStaticMarkup(createElement(TutorialGuide))).toBe("");
  });

  it("sa forme, sa taille et sa durée sont des jetons de :root, lus aussi par la nage hors de l'élément", () => {
    for (const token of [
      "--tuto-guide:",
      "--tuto-guide-halo:",
      "--tuto-guide-size:",
      "--dur-tuto-swim:",
    ])
      expect(root()).toContain(token);
    const swim = /\.tuto-swim \{([\s\S]*?)\}/.exec(sheet("./TutorialGuideArt.css"))?.[1] ?? "";
    expect(swim).toContain("width: var(--tuto-guide-size)");
    expect(swim).toContain("position: fixed");
    expect(swim).toContain("pointer-events: none");
  });

  it("sa place reste vide pendant qu'il file", () => {
    expect(sheet("./TutorialGuideArt.css")).toMatch(
      /\[data-tuto-ring\]\[data-tuto-ring\]\[data-tuto-swim\]::after \{\s*opacity: 0;/,
    );
  });

  it("il ne grossit jamais, ne bouge que par transform et opacity (G-52, G-54)", () => {
    for (const name of ["tuto-swim", "tuto-bubble"]) {
      const body = keyframes(name);
      expect(body).not.toBe("");
      expect(body).not.toMatch(/scale/);
      const moved = [...body.matchAll(/^\s+([a-z-]+):/gm)].map((match) => match[1]);
      expect(moved.every((property) => property === "transform" || property === "opacity")).toBe(
        true,
      );
    }
  });

  it("il file de l'encre qu'il avait au repos : le bleu de la planche sur la cellule", () => {
    const css = sheet("./TutorialGuideArt.css");
    expect(css).toMatch(/\.tuto-swim-cell::after \{[^}]*background: var\(--tuto-swim-ink\);/);
    expect(css).toMatch(/\.tuto-swim-bubble \{[^}]*border: 1px solid var\(--tuto-swim-ink\);/);
  });

  it("le réglage pris pendant une nage : le guide reparaît aussitôt à sa place (G-53)", () => {
    // Même sélecteur, même poids : c'est la règle écrite après qui gagne. Le retour du guide sous
    // « réduire les animations » doit donc suivre, dans la même feuille, la règle qui le cache.
    const css = sheet("./TutorialGuideArt.css");
    const hidden =
      /\[data-tuto-ring\]\[data-tuto-ring\]\[data-tuto-swim\]::after \{\s*opacity: 0;/.exec(css);
    const back =
      /@media \(prefers-reduced-motion: reduce\) \{[^@]*\[data-tuto-ring\]\[data-tuto-ring\]\[data-tuto-swim\]::after \{\s*opacity: 1;/.exec(
        css,
      );
    expect(hidden).not.toBeNull();
    expect(back).not.toBeNull();
    expect(back?.index ?? -1).toBeGreaterThan(hidden?.index ?? Number.POSITIVE_INFINITY);
  });

  it("« réduire les animations » : il ne file pas (G-53)", () => {
    expect(sheet("./TutorialGuideArt.css")).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{\s*\.tuto-swim \{\s*display: none;\s*\}/,
    );
  });

  it("le dessin du guide et sa nage se chargent à la demande, hors du premier chargement (F-15)", () => {
    for (const first of ["./TutorialLayer.css", "../theme/motion.css", "../theme/app.css"])
      expect(sheet(first)).not.toMatch(
        /\.tuto-swim|@keyframes tuto-(swim|bubble)|--tuto-guide-shape/,
      );
    const guide = sheet("./TutorialGuide.tsx");
    expect(guide).not.toMatch(/from "\.\/TutorialGuideArt"/);
    expect(guide).toContain(`import("./TutorialGuideArt")`);
    expect(sheet("./TutorialGuideArt.tsx")).toContain(`import "./TutorialGuideArt.css";`);
  });
});
