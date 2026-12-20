import { createPlayer, describeCreature } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CellLive } from "./CellLive";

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
const css = disk.readFileSync(new URL("./CellLive.css", import.meta.url), "utf8");

describe("votre cellule sur la lame (ADR 0140, réponse du propriétaire)", () => {
  it("la cellule dessinée par le jeu, sans gravure ni image ; au repos, elle ne frissonne pas", () => {
    const state = createPlayer(3, 0, 1000);
    const markup = renderToStaticMarkup(
      createElement(CellLive, {
        state,
        creature: describeCreature(state),
        label: "Votre cellule",
        onTap: () => undefined,
        lang: "fr",
      }),
    );
    expect(markup).toContain('class="cell-live"');
    expect(markup).not.toContain("<img");
    expect(markup).not.toContain("is-shivering");
  });

  it("le frisson ne fait bouger que la transformation, et ne grossit jamais (G-52, G-54)", () => {
    const frames = /@keyframes cell-shiver \{([\s\S]*?)\n\}/.exec(css)?.[1] ?? "";
    expect(frames).toContain("transform");
    expect(frames).not.toMatch(/scale|opacity|filter|width|height/);
    expect(css).toContain("animation: cell-shiver var(--dur-shiver) var(--ease-precise);");
  });
});
