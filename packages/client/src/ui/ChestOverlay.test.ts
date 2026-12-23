import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ChestOverlay } from "./ChestOverlay";

/** Le coffre à ouvrir, avant qu'on le touche. */
function closed(waiting: number, all: boolean): string {
  const nothing = () => null;
  return renderToStaticMarkup(
    createElement(ChestOverlay, {
      lang: "fr",
      title: "Coffre du Léviathan",
      tone: "leviathan",
      waiting,
      onOpen: nothing,
      ...(all ? { onOpenAll: nothing } : {}),
      onNext: () => undefined,
      onClose: () => undefined,
    }),
  );
}

describe("ouvrir tous les coffres d'un geste (QV-09)", () => {
  it("plusieurs coffres attendent : le bouton dit combien", () => {
    expect(closed(3, true)).toContain("Ouvrir les 3 coffres");
  });

  it("un seul coffre, ou un coffre de quête : pas de bouton", () => {
    expect(closed(1, true)).not.toContain('data-testid="chest-open-all"');
    expect(closed(3, false)).not.toContain('data-testid="chest-open-all"');
  });
});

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
const sheet = (name: string): string => disk.readFileSync(new URL(name, import.meta.url), "utf8");

describe("le chapeau du coffre champignon (G-54, ADR 0152)", () => {
  const app = sheet("./ChestOverlay.css");
  const tokens = sheet("../theme/tokens.css");
  /** Une couleur `#rrggbb` des jetons, en trois nombres. */
  const color = (name: string): number[] => {
    const hex = new RegExp(`--${name}: #([0-9a-f]{6});`).exec(tokens)?.[1] ?? "";
    return [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16));
  };

  it("son lavis flou n'est mélangé à rien : seule l'exception du flou est écrite", () => {
    const spore = [...app.matchAll(/\.spore[\w-]* \{[^}]*\}/g)].map((rule) => rule[0]);
    expect(spore.length).toBeGreaterThan(0);
    for (const rule of spore) expect(rule).not.toMatch(/mix-blend-mode/);
  });

  it("posé sur le papier sombre, il garde trois teintes distinctes : quête, défi, Léviathan", () => {
    const wash = /\.spore-wash \{[^}]*opacity: ([\d.]+);/.exec(app)?.[1];
    const alpha = Number(wash);
    expect(alpha).toBeGreaterThan(0);
    const paper = color("panel");
    const tones = ["plate-verdigris", "plate-gamboge", "plate-madder"].map((name) =>
      color(name).map((value, i) => alpha * value + (1 - alpha) * (paper[i] ?? 0)),
    );
    for (const [i, one] of tones.entries())
      for (const other of tones.slice(i + 1)) {
        const gap = Math.max(...one.map((value, c) => Math.abs(value - (other[c] ?? 0))));
        expect(gap).toBeGreaterThan(24);
      }
  });
});
