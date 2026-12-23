import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LineIcon } from "./LineIcon";
import type { LineIconName } from "./LineIcon";

/** Les noms des icônes, lus dans leur table (le client n'a pas les types de Node). */
const source = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process
  .getBuiltinModule("node:fs")
  .readFileSync(new URL("./LineIcon.tsx", import.meta.url), "utf8");
const table = source.slice(source.indexOf("const PATHS = {"), source.indexOf("} as const"));
const names = [...table.matchAll(/^ {2}(\w+): \[/gm)].map((match) => match[1] as LineIconName);

/** Le dessin d'une icône, ses nombres arrondis à l'unité. */
const shape = (name: LineIconName): string =>
  [...renderToStaticMarkup(createElement(LineIcon, { name })).matchAll(/ d="([^"]*)"/g)]
    .map((match) => (match[1] ?? "").replace(/-?\d*\.?\d+/g, (n) => String(Math.round(Number(n)))))
    .join("|");

describe("les icônes au trait (G-04)", () => {
  it("un rôle, un dessin : deux icônes ne reprennent jamais la même forme", () => {
    expect(names.length).toBeGreaterThan(40);
    const seen = new Map<string, LineIconName>();
    for (const name of names) {
      const drawn = shape(name);
      expect(
        seen.get(drawn),
        `${name} reprend le dessin de ${seen.get(drawn) ?? ""}`,
      ).toBeUndefined();
      seen.set(drawn, name);
    }
  });

  it("l'alerte et l'irréversible, gagné et fait, la puissance, l'étoile d'un héros et celle d'une note se distinguent", () => {
    for (const [a, b] of [
      ["alert", "warning"],
      ["won", "done"],
      ["power", "star"],
      ["star", "rating"],
      ["power", "rating"],
    ] as const) {
      expect(shape(a)).not.toBe(shape(b));
      expect(shape(a).split("|")[0]).not.toBe(shape(b).split("|")[0]);
    }
  });
});
