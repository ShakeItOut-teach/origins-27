import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { declared } from "../game/sheetRules";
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

const rule = (selector: string) =>
  sheet("./TutorialGuideArt.css").split(`\n${selector} {`)[1]?.split("}")[0] ?? "";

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
    const swim = {
      id: 1,
      element: null as unknown as Element,
      turn: "-55deg",
      transform: "matrix(1, 0, 0, 1, 5, 7)",
      x: 12,
      y: 34,
    };
    const html = renderToStaticMarkup(
      createElement(TutorialGuideArt, { shown: [swim], onEnd: () => undefined }),
    );
    expect(html).toContain(
      'style="left:12px;top:34px;transform:matrix(1, 0, 0, 1, 5, 7);--tuto-guide-turn:-55deg"',
    );
  });

  it("ses bulles montent, dans quelque sens qu'il pointe", () => {
    expect(rule(".tuto-swim-bubble")).toContain("rotate: calc(-1 * var(--tuto-guide-turn));");
  });

  it("sur un bouton, il se tient debout sur le bord droit, à mi-hauteur, hors du libellé", () => {
    const button = rule(".button[data-tuto-ring],\n.season-next[data-tuto-ring]");
    expect(button).toContain("--tuto-guide-turn: 15deg;");
    expect(button).toContain("--tuto-guide-top: calc(50% - 24px);");
    expect(button).toContain("--tuto-guide-left: calc(100% - 26px);");
    const spy = rule(".send-spy[data-tuto-ring]");
    expect(spy).toContain("--tuto-guide-left: calc(100% - 16px);");
    expect(spy).not.toContain("--tuto-guide-top");
    expect(root("./TutorialGuideShape.css")).toContain("--tuto-guide-size: 52px;");
  });

  it("plus petite sous 360 px, elle garde son milieu : ses réglages de place valent toujours (ADR 0289)", () => {
    const narrow = sheet("./TutorialGuideShape.css").split("@media (max-width: 359px) {")[1] ?? "";
    expect(narrow).toContain("--tuto-guide-size: 40px;");
    expect(root("./TutorialGuideShape.css")).toContain(
      "--tuto-guide-middle: calc((52px - var(--tuto-guide-size)) / 2);",
    );
    const moved = "  translate: var(--tuto-guide-middle) var(--tuto-guide-middle);";
    expect(sheet("./TutorialGuideArt.css").split(moved)).toHaveLength(3);
  });

  it("il ne change la marge d'aucun bouton : aucun libellé ne bouge quand il se pose (G-51)", () => {
    const css = sheet("./TutorialGuideArt.css");
    const spaced = [...css.matchAll(/([^{}]+)\{[^{}]*(?:padding|margin)[^{}]*\}/g)];
    expect(spaced.map((match) => match[1]?.trim())).toEqual([".tree-detail:has([data-tuto-ring])"]);
  });

  it("au bord de l'écran, de la carte ou d'un voisin, le cadre se dessine dans l'élément", () => {
    const tight = [
      ".map-dock [data-tuto-ring]",
      ".map-tools .glyph-button[data-tuto-ring]",
      ".army-role[data-tuto-ring]",
      ".page-tabs [data-tuto-ring]",
      ".tabbar [data-tuto-ring]",
    ];
    const css = sheet("./TutorialGuideArt.css");
    expect(declared(css, tight.join(", "), "--tuto-offset")).toBe("-5px");
    expect(
      declared(sheet("./TutorialLayer.css"), "[data-tuto-ring], [data-tuto-also]", "--tuto-line"),
    ).toBe("5px");
  });

  it("dans la liste des rivaux, il reste dans sa rangée, hors des noms, des gardes et des durées", () => {
    const narrow = rule(".rival[data-tuto-ring]");
    expect(narrow).toContain("--tuto-guide-turn: 55deg;");
    expect(narrow).toContain("--tuto-guide-top: calc(50% - 27px);");
    expect(narrow).toContain("--tuto-guide-left: -14px;");
    const wide = /@media \(min-width: 375px\) \{([\s\S]*?)\n\}/.exec(
      sheet("./TutorialGuideArt.css"),
    )?.[1];
    expect(wide).toMatch(
      /\.rival\[data-tuto-ring\] \{\s*--tuto-guide-turn: -55deg;\s*--tuto-guide-top: calc\(100% - 45px\);\s*--tuto-guide-left: calc\(100% - 62px\);/,
    );
    expect(sheet("./RivalsView.css")).toContain("@media (max-width: 374px)");
  });

  it("sous 360 px, il laisse libre le prix du chantier", () => {
    const narrow = /@media \(max-width: 359px\) \{([\s\S]*?)\n\}/.exec(
      sheet("./TutorialGuideArt.css"),
    )?.[1];
    expect(narrow).toMatch(/\.level-button\[data-tuto-ring\] \{[^}]*--tuto-guide-left: -26px;/);
  });

  it("sous 360 px, sur un organite du bord droit, il se tient du côté de la cellule, pas sur la case du dessous", () => {
    const narrow = /@media \(max-width: 359px\) \{([\s\S]*?)\n\}/.exec(
      sheet("./TutorialGuideArt.css"),
    )?.[1];
    const slot = /\.slide-organelle\[data-tuto-ring\] \{([^}]*)\}/.exec(narrow ?? "")?.[1];
    expect(slot).toContain("--tuto-inward: clamp(0, (var(--x) - 0.8) * 1000, 1);");
    for (const place of ["turn", "top", "left"])
      expect(slot).toMatch(new RegExp(`--tuto-guide-${place}: calc\\([^;]*--tuto-inward`));
  });

  it("sur un repère du haut, il laisse lire les compteurs", () => {
    const rail = rule(".info-rail [data-tuto-ring]");
    expect(rail).toContain("--tuto-guide-turn: -55deg;");
    expect(rail).toContain("--tuto-guide-top: calc(50% - 26px);");
    expect(rail).toContain("--tuto-guide-left: calc(100% - 12px);");
  });

  it("dans la bulle d'un repère, il reste dans l'écran et sous le nom de la prochaine ouverture", () => {
    expect(rule(".info-rail-pop [data-tuto-ring]")).toContain(
      "--tuto-guide-left: calc(100% - 44px);",
    );
    expect(rule(".info-rail-pop .season-next[data-tuto-ring]")).toContain(
      "--tuto-guide-top: calc(100% - 20px);",
    );
  });

  it("la fiche ou le panneau qui le porte ne glisse pas de côté", () => {
    const wide = ".sheet:has([data-tuto-ring]),\n.cut-legend-panel:has([data-tuto-ring])";
    expect(rule(wide)).toContain("overflow-x: hidden;");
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
