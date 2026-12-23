import { describe, expect, it } from "vitest";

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

const shipped = ["client", "core", "data"].flatMap((name) => {
  const root = new URL(`../../${name}/src/`, import.meta.url);
  return disk
    .readdirSync(root, { recursive: true })
    .filter((path) => /\.tsx?$/.test(path) && !/\.test\.tsx?$/.test(path))
    .map((path) => ({
      path: `${name}/${path.replaceAll("\\", "/")}`,
      text: disk.readFileSync(new URL(path, root), "utf8"),
    }));
});

describe("un vieux téléphone lit tout le code livré (C-16)", () => {
  it("aucun regard en arrière dans le code livré : un vieux Safari n'ouvrirait pas l'écran", () => {
    expect(shipped.length).toBeGreaterThan(300);
    expect(shipped.filter(({ text }) => /\(\?<[=!]/.test(text)).map(({ path }) => path)).toEqual(
      [],
    );
  });
});
