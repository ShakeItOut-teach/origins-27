import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MOTION_BEAT } from "../game/tripStamp";
import { TroopIcon } from "./TroopGlyph";

/** Les feuilles telles qu'elles sont écrites (le client n'a pas les types de Node). */
const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");
const css = disk.readFileSync(new URL("./TroopGlyph.css", import.meta.url), "utf8");
const rule = (selector: string): string => {
  const start = css.indexOf(`${selector} {`);
  return css.slice(start, css.indexOf("}", start));
};

describe("une cellule fille gravée (ADR 0107)", () => {
  it("porte son rang dans une étiquette de la couleur du rang (choix 9A, 17A)", () => {
    const html = renderToStaticMarkup(createElement(TroopIcon, { id: "copepod", size: 24 }));
    expect(html).toContain('class="troop-rank is-rank-3"');
    expect(html).toMatch(/is-rank-3"[^>]*>3</);
    expect(html).toContain('data-glyph="troop-copepod"');
  });

  it("dans un texte, à 20 px, l'étiquette se tait : le nom est à côté", () => {
    const html = renderToStaticMarkup(createElement(TroopIcon, { id: "hunter" }));
    expect(html).not.toContain("troop-rank");
  });

  it("ne dit rien au lecteur d'écran", () => {
    const html = renderToStaticMarkup(createElement(TroopIcon, { id: "hunter", size: 32 }));
    expect(html).toMatch(/^<span[^>]*aria-hidden="true"/);
  });

  it("vivante, ses morceaux qui bougent sont des groupes autour de leur point d'attache", () => {
    const html = renderToStaticMarkup(
      createElement(TroopIcon, { id: "swift", size: 24, alive: "swim" }),
    );
    expect(html).toContain("is-swim");
    expect(html).toContain('class="glyph-part is-whip"');
    expect(html).toMatch(/--origin:\s*30px 23\.4px/);
  });

  it("le chiffre à 10 px, la seule taille sous 12 px (choix 18A)", () => {
    expect(rule(".troop-rank")).toContain("font-size: var(--font-size-tag);");
  });

  it("l'étiquette : le filet de la charte et un pas de l'échelle (G-46, G-44)", () => {
    expect(rule(".troop-rank")).toContain("border: var(--line);");
    expect(rule(".troop-rank")).toContain("padding: 0 var(--space-1);");
  });

  it("jamais une forme floutée qui bouge (G-54) : le lavis de ce qui bouge perd son flou", () => {
    expect(css).toMatch(
      /\.troop-glyph \.glyph-part \.glyph-wash,\s*\.troop-glyph\.is-swim \.glyph-wash \{\s*filter: none;/,
    );
  });

  it("chaque mouvement a son jeton de durée (G-50)", () => {
    const durations = [...css.matchAll(/animation-duration:\s*([^;]+);/g)].map((found) => found[1]);
    expect(durations.length).toBeGreaterThan(0);
    expect(
      durations.every((value) => /^var\(--dur-(beat|stroke|sway|drift|spin)\)$/.test(value ?? "")),
    ).toBe(true);
  });

  it("la carte et le Centrosome donnent la même durée à chaque mouvement", () => {
    const timed = [...css.matchAll(/([^{}]+)\{[^}]*animation-duration: var\(--dur-([a-z]+)\)/g)];
    for (const [motion, beat] of Object.entries(MOTION_BEAT)) {
      const said = timed.filter(([, selector = ""]) =>
        new RegExp(`\\.is-${motion}\\b`).test(selector),
      );
      expect(said.map(([, , name]) => name)).toEqual([beat]);
    }
  });

  it("une teinte claire par rang, le texte clair au rang 5, le chiffre sombre (choix 17A, ADR 0138)", () => {
    for (const rank of [1, 2, 3, 4, 5]) {
      expect(rule(`.troop-rank.is-rank-${String(rank)}`)).toContain(
        `background: var(--rank-${String(rank)});`,
      );
    }
    expect(rule(".troop-rank")).toContain("color: var(--on-light);");
  });
});
