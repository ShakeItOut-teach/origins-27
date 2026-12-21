import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { WaitBadge } from "./WaitBadge";

/** La feuille telle qu'elle est écrite (le client n'a pas les types de Node). */
const css = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process
  .getBuiltinModule("node:fs")
  .readFileSync(new URL("./WaitBadge.css", import.meta.url), "utf8");

describe("la pastille d'attente (G-57)", () => {
  it("sur une rubrique, une récompense a une autre forme qu'une tâche, pas seulement l'or", () => {
    const reward = renderToStaticMarkup(
      createElement(WaitBadge, { waiting: { count: 2, tone: "reward" }, on: "rubric" }),
    );
    expect(reward).toContain("is-reward");
    expect(css).toMatch(/\.wait-badge\.is-reward::before \{[^}]*border-radius: 50%;/);
  });
});
