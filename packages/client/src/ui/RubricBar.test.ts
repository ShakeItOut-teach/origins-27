import { describe, expect, it } from "vitest";

/** La feuille telle qu'elle est écrite : les tests ne chargent pas le CSS. */
const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");
const css = disk.readFileSync(new URL("./RubricBar.css", import.meta.url), "utf8");
const badge = disk.readFileSync(new URL("./WaitBadge.css", import.meta.url), "utf8");

describe("la rangée des rubriques (Quêtes, Stock…)", () => {
  it("reste épinglée en haut, sous les compteurs, quand la page défile (retour du 13/12/2026)", () => {
    const rule = /\.rubrics:not\(\.is-docked\)\s*\{([^}]*)\}/.exec(css)?.[1] ?? "";
    expect(rule).toContain("position: sticky");
    expect(rule).toContain("var(--counters-room)");
    expect(rule).toContain("var(--layer-rubrics)");
  });

  it("épinglée, elle laisse voir la pastille d'attente qui dépasse au-dessus d'elle (3e relecture)", () => {
    const pin = /\.rubrics:not\(\.is-docked\)\s*\{[^}]*top:\s*([^;]*);/.exec(css)?.[1] ?? "";
    const rise = /\.wait-badge\.on-rubric\s*\{[^}]*top:\s*calc\(-1 \* (var\([^)]*\))\)/.exec(
      badge,
    )?.[1];
    expect(rise).toBeDefined();
    expect(pin.replace(/\s+/g, " ")).toBe(`calc(var(--counters-room) + ${rise ?? ""})`);
  });
});
