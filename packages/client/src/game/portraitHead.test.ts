import { FIGURE_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { portraitHead } from "./portraitHead";

const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => { existsSync: (path: URL) => boolean };
    };
  }
).process.getBuiltinModule("node:fs");

describe("l'image d'une tête (ADR 0191)", () => {
  it("chaque figure à gagner a la sienne dans le jeu, en grand et en petit", () => {
    for (const figure of FIGURE_IDS) {
      if (figure === "cell") continue;
      for (const big of [true, false]) {
        const path = portraitHead(figure, big);
        expect(path.includes("/petit/")).toBe(!big);
        expect(disk.existsSync(new URL(`../../public${path}`, import.meta.url)), path).toBe(true);
      }
    }
  });
});
