import { createPlayer } from "@o27/core";
import { createElement } from "react";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Place, Rubric } from "../game/tabs";
import { TabPages } from "./TabPages";

/** Les feuilles de style telles qu'elles sont écrites (le client n'a pas les types de Node). */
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
const sheets = disk
  .readdirSync(src, { recursive: true })
  .filter((path) => path.endsWith(".css"))
  .map((path) => ({ path, text: disk.readFileSync(new URL(path, src), "utf8") }));

/** Les règles d'une feuille, commentaires retirés : le sélecteur et ce qu'il dit. */
function rules(text: string): { selector: string; body: string }[] {
  return [...text.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]*)\{([^{}]*)\}/g)].map(
    (found) => ({ selector: (found[1] ?? "").trim(), body: found[2] ?? "" }),
  );
}
const all = sheets.flatMap(({ path, text }) => rules(text).map((rule) => ({ path, ...rule })));

/** Les règles qui visent la rangée elle-même (et non ses cases, `.rubric`). */
const onRow = all.filter((rule) =>
  rule.selector.split(",").some((part) => /\.rubrics(?![\w-])(?![^(]*\))/.test(part)),
);

/** La valeur d'une propriété dans le corps d'une règle, ou null. */
function valueOf(body: string, property: string): string | null {
  return new RegExp(`(?:^|;|\\s)${property}\\s*:\\s*([^;]+);`).exec(body)?.[1]?.trim() ?? null;
}

const PLACE = ["position", "top", "right", "bottom", "left", "inset", "margin", "transform"];
const SIZE = ["width", "min-width", "max-width"];

/**
 * Demande du propriétaire du 16/12/2026 (ADR 0130) : « il y a aussi la barre du haut d'onglets
 * qui n'est pas fixée quel qu'en soit l'écran... Ca doit rester fixe et aligné ». Puis, à la
 * question de la carte : « En haut partout ». La rangée est au même pixel et à la même largeur
 * sur toutes les pages, carte comprise, qu'on ait défilé ou non.
 */
describe("la rangée des rubriques est fixe et alignée partout (ADR 0130)", () => {
  it("une seule règle dit sa place et sa largeur : celle de la rangée, quelle que soit la page", () => {
    const placing = onRow
      .filter((rule) => [...PLACE, ...SIZE].some((name) => valueOf(rule.body, name) !== null))
      .map((rule) => `${rule.path} : ${rule.selector}`);
    expect(placing).toEqual([expect.stringMatching(/RubricBar\.css : \.rubrics$/)]);
  });

  it("fixe sous la barre des compteurs : elle ne suit pas la page qui défile", () => {
    const row = onRow.find((rule) => rule.selector === ".rubrics")?.body ?? "";
    expect(valueOf(row, "position")).toBe("fixed");
    expect(valueOf(row, "top")).toContain("var(--counters-paper-room");
    expect(valueOf(row, "bottom")).toBeNull();
  });

  it("une seule largeur, la même pour toutes les pages", () => {
    const row = onRow.find((rule) => rule.selector === ".rubrics")?.body ?? "";
    expect(valueOf(row, "width")).toBe("min(100% - 2 * var(--page-side, var(--space-4)), 640px)");
  });

  it("plus de variante posée en bas, sur la carte ou ailleurs", () => {
    const docked = sheets
      .filter(({ text }) => /\.rubrics[^{]*is-docked|is-docked[^{]*\.rubrics/.test(text))
      .map(({ path }) => path);
    expect(docked).toEqual([]);
  });

  it("devant l'océan, qui passe dessous, sans en changer la place", () => {
    const ocean = onRow.filter((rule) => rule.selector.includes(".lens-world"));
    expect(ocean.map((rule) => valueOf(rule.body, "z-index"))).toEqual(["var(--layer-tabs)"]);
  });
});

/** Un joueur avancé : la goutte est devenue l'océan. */
function player() {
  const base = createPlayer(7, 0, 1000, { worldSeed: 3, slot: 4 });
  return { ...base, tier: 12 };
}

/** La balise ouvrante de la rangée, trouvée par son `data-testid`, sur la page de cet onglet. */
function rowTag(place: Place, rubrics: readonly Rubric[]): string {
  const nothing: ReactNode = null;
  const html = renderToStaticMarkup(
    createElement(TabPages, {
      state: player(),
      lang: "fr",
      place,
      rubrics,
      waiting: {},
      onRubric: () => undefined,
      community: null,
      feeds: { news: nothing, politics: nothing, chat: nothing },
      incoming: nothing,
      onOrder: () => true,
      send: () => ({ ok: false as const, error: "locked" as const }),
      onOpenBattle: () => undefined,
      onOpenStore: () => undefined,
      onOpenOrganelle: () => undefined,
      stock: nothing,
      arrival: null,
    }),
  );
  return /<[^>]*data-testid="rubrics"[^>]*>/.exec(html)?.[0] ?? "";
}

describe("la rangée est la même sur chaque page", () => {
  it("la carte, ses rubriques, les coffres et les rivaux rendent la même rangée", () => {
    const tags = [
      rowTag({ tab: "map", rubric: "chart" }, ["chart", "events", "calendar"]),
      rowTag({ tab: "map", rubric: "calendar" }, ["chart", "events", "calendar"]),
      rowTag({ tab: "heroes", rubric: "chests" }, ["chests", "stock"]),
      rowTag({ tab: "stories", rubric: "defense" }, ["reports", "defense"]),
    ];
    expect(tags[0]).not.toBe("");
    expect(new Set(tags).size).toBe(1);
  });
});
