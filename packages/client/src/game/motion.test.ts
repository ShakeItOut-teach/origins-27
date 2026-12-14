import { describe, expect, it } from "vitest";
import { planFrame } from "./motion";

/** Les sources du jeu telles qu'elles sont écrites (le client n'a pas les types de Node). */
const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
        readdirSync: (path: URL, options: { recursive: true }) => string[];
      };
    };
  }
).process.getBuiltinModule("node:fs");
const src = new URL("../", import.meta.url);

describe("réduire les animations : une planche PixiJS immobile (charte G-53)", () => {
  const scene = { day: 1 };

  it("vivante : chaque image est dessinée, à l'heure qu'il est", () => {
    const first = planFrame(null, { now: 1000, still: false, inputs: scene, size: "300x300" });
    const second = planFrame(first.clock, {
      now: 1016,
      still: false,
      inputs: scene,
      size: "300x300",
    });
    expect([first.draw, first.time, second.draw, second.time]).toEqual([true, 1000, true, 1016]);
  });

  it("immobile : un seul dessin, puis rien tant que rien ne change", () => {
    const first = planFrame(null, { now: 1000, still: true, inputs: scene, size: "300x300" });
    const second = planFrame(first.clock, {
      now: 5000,
      still: true,
      inputs: scene,
      size: "300x300",
    });
    expect([first.draw, first.time, second.draw]).toEqual([true, 1000, false]);
  });

  it("immobile : l'état ou la taille changent, on redessine, toujours à la même heure figée", () => {
    const first = planFrame(null, { now: 1000, still: true, inputs: scene, size: "300x300" });
    const moved = planFrame(first.clock, {
      now: 9000,
      still: true,
      inputs: { day: 2 },
      size: "300x300",
    });
    const resized = planFrame(moved.clock, {
      now: 9500,
      still: true,
      inputs: { day: 2 },
      size: "320x300",
    });
    expect([moved.draw, moved.time, resized.draw, resized.time]).toEqual([true, 1000, true, 1000]);
  });

  it("le réglage change en cours de partie : la planche se fige à cet instant, puis repart", () => {
    const live = planFrame(null, { now: 1000, still: false, inputs: scene, size: "300x300" });
    const frozen = planFrame(live.clock, {
      now: 2000,
      still: true,
      inputs: scene,
      size: "300x300",
    });
    const again = planFrame(frozen.clock, {
      now: 3000,
      still: false,
      inputs: scene,
      size: "300x300",
    });
    expect([frozen.draw, frozen.time, again.draw, again.time]).toEqual([true, 2000, true, 3000]);
  });
});

describe("le réglage « réduire les animations » se lit à un seul endroit (charte G-53)", () => {
  it("aucun fichier du client, hors game/motion.ts, ne lit prefers-reduced-motion", () => {
    const found = disk
      .readdirSync(src, { recursive: true })
      .map((file) => file.replaceAll("\\", "/"))
      .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
      .filter((file) =>
        disk.readFileSync(new URL(file, src), "utf8").includes("prefers-reduced-motion"),
      );
    expect(found).toEqual(["game/motion.ts"]);
  });

  it("les feuilles de style : un bloc coupe toute animation et toute transition", () => {
    const sheet = disk.readFileSync(new URL("theme/app.css", src), "utf8");
    const block =
      /@media \(prefers-reduced-motion: reduce\) \{\s*\*,\s*\*::before,\s*\*::after \{([^}]*)\}/.exec(
        sheet,
      );
    expect(block?.[1]).toMatch(/animation: none !important;/);
    expect(block?.[1]).toMatch(/transition: none !important;/);
  });
});
