import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { TutorialGuide } from "./TutorialGuide";
import { TutorialGuideArt } from "./TutorialGuideArt";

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

const root = (path: string) => /:root\s*\{([\s\S]*?)\n\}/.exec(sheet(path))?.[1] ?? "";

/** Le corps d'une règle d'animation. */
const keyframes = (name: string) =>
  new RegExp(`@keyframes ${name} \\{([\\s\\S]*?)\\n\\}`).exec(
    sheet("./TutorialGuideArt.css"),
  )?.[1] ?? "";

const reduced = () =>
  /@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\}/.exec(
    sheet("./TutorialGuideArt.css"),
  )?.[1] ?? "";

describe("le guide du tuto (ADR 0137, ADR 0235)", () => {
  it("rien à l'écran tant que personne ne l'a touché", () => {
    expect(renderToStaticMarkup(createElement(TutorialGuide))).toBe("");
  });

  it("sa forme, sa taille et sa durée sont des jetons de :root, lus aussi par la nage hors de l'élément", () => {
    for (const token of ["--tuto-guide:", "--tuto-guide-halo:", "--tuto-guide-size:"])
      expect(root("./TutorialGuideShape.css")).toContain(token);
    expect(root("../theme/tokens.css")).toContain("--dur-tuto-swim:");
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
    for (const name of ["tuto-point", "tuto-swim", "tuto-bubble"]) {
      const body = keyframes(name);
      expect(body).not.toBe("");
      expect(body).not.toMatch(/scale/);
      const moved = [...body.matchAll(/^\s+([a-z-]+):/gm)].map((match) => match[1]);
      expect(moved.every((property) => property === "transform" || property === "opacity")).toBe(
        true,
      );
    }
  });

  it("la forme du guide n'est recopiée dans aucune feuille : ses deux composants l'importent", () => {
    for (const name of ["TutorialGuideArt", "GuideWelcomeSheet"]) {
      expect(sheet(`./${name}.css`)).not.toContain("@import");
      expect(sheet(`./${name}.tsx`)).toContain('import "./TutorialGuideShape.css";');
    }
  });

  it("il porte la couleur de la signature, au repos comme à la nage", () => {
    const css = sheet("./TutorialGuideArt.css");
    expect(css).toMatch(
      /\[data-tuto-ring\]\[data-tuto-ring\]::after \{[^}]*background: var\(--signature\);/,
    );
    expect(css).toMatch(/\.tuto-swim-cell::after \{[^}]*background: var\(--signature\);/);
  });

  it("il file dans le sens où il pointait", () => {
    const css = sheet("./TutorialGuideArt.css");
    expect(css).toMatch(/\.tuto-swim \{[^}]*rotate: var\(--tuto-guide-turn\);/);
    const swim = { id: 1, element: null as unknown as Element, turn: "-55deg", x: 12, y: 34 };
    const html = renderToStaticMarkup(
      createElement(TutorialGuideArt, { shown: [swim], onEnd: () => undefined }),
    );
    expect(html).toContain('style="left:12px;top:34px;--tuto-guide-turn:-55deg"');
  });

  it("sur un bouton, il se tient à mi-hauteur : rien ne passe sous le bord de l'écran", () => {
    const css = sheet("./TutorialGuideArt.css");
    expect(css).toMatch(
      /\.button\[data-tuto-ring\],[^{]*\{[^}]*--tuto-guide-top: calc\(50% - 26px\);/,
    );
    expect(css).not.toMatch(/\.send-(?:go|spy)[^{]*\{[^}]*--tuto-guide-top/);
    expect(root("./TutorialGuideShape.css")).toContain("--tuto-guide-size: 52px;");
  });

  it("sur la carte, il laisse libre le coin du point qui dit à qui est le lieu", () => {
    expect(sheet("./TutorialGuideArt.css")).toMatch(
      /\.map-spot\[data-tuto-ring\] \{[^}]*--tuto-guide-top: -38px;\s*--tuto-guide-left: -32px;/,
    );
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
    expect(reduced()).toMatch(/\.tuto-swim \{\s*display: none;\s*\}/);
  });

  it("« réduire les animations » : le guide montre sans aller et venir (G-53)", () => {
    expect(reduced()).toMatch(
      /\[data-tuto-ring\]\[data-tuto-ring\]::before,\s*\[data-tuto-ring\]\[data-tuto-ring\]::after \{\s*animation: none;\s*\}/,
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
