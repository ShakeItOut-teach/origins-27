import { describe, expect, it } from "vitest";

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
const canvas = disk.readFileSync(new URL("../cell/CellCanvas.tsx", import.meta.url), "utf8");

describe("le cadre du tuto sur la cellule (C-04)", () => {
  it("vise le canevas de la cellule dessinée, qui existe bien", () => {
    expect(canvas).toContain('className="lens-canvas"');
    expect(css).toMatch(/\.lens \[data-tuto-ring\]:not\(\.lens-canvas\) \{/);
    expect(css).toMatch(
      /\.lens-canvas\[data-tuto-ring\] \{[^}]*--tuto-guide-top: calc\(58% - 7px\);/,
    );
  });

  it("ne vise plus la gravure retirée", () => {
    expect(css).not.toContain(".cell-art");
  });
});
