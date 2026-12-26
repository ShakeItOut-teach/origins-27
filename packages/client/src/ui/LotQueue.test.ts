import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { BirthLine } from "../game/centrosome";
import { centrosomeText } from "../game/centrosomeText";
import { readSheet, ruleOf } from "../game/tokenSheet.fixture";
import { LotQueue } from "./LotQueue";

const line = (count: number): BirthLine => ({
  troop: "trilobite",
  count,
  running: false,
  holes: { d: "3 h", at: "12:00" },
});

const queue = (counts: readonly number[], lastFirst = true): string =>
  renderToStaticMarkup(
    createElement(LotQueue, {
      ...{ lang: "fr", lastFirst, timed: true, open: false, testId: "splicing" },
      lines: counts.map(line),
      onOpen: () => undefined,
      children: null,
    }),
  );

const css = readSheet("../ui/BirthQueue.css");

describe("la file repliée ne coupe jamais un nombre de troupes", () => {
  it("le premier lot a sa place à lui, les autres et la durée viennent après", () => {
    const html = queue([1200, 98_700]);
    const [first, others] = [html.indexOf("98,7k"), html.indexOf("births-others")];
    expect(first).toBeGreaterThan(0);
    expect(others).toBeGreaterThan(first);
    expect(html.lastIndexOf("birth-lot")).toBeGreaterThan(others);
    expect(html.indexOf("births-left")).toBeGreaterThan(others);
  });

  it("« Annuler » montre d'abord le lot qu'il retire, sinon celui qui avance", () => {
    expect(queue([7, 12, 98_700])).toMatch(/births-lots"><span[^>]*aria-label="[^"]*98/);
    expect(queue([7, 12, 98_700], false)).toMatch(/births-lots"><span[^>]*aria-label="[^"]*× 7,/);
  });

  it("« … » vient des textes et reste muet", () => {
    const more = centrosomeText("fr", "centro.born.more");
    expect(queue([7, 12])).toContain(`<span class="births-more" aria-hidden="true">${more}</span>`);
    expect(css).not.toMatch(/content: "[^"]/);
  });

  it("un lot seul n'annonce aucun autre lot", () => {
    expect(queue([98_700])).not.toContain("births-others");
  });

  it("ce qui ne tient pas passe à la ligne, hors de vue, au lieu d'être rétréci", () => {
    expect(ruleOf(css, ".births-lots,\n.births-rest")).toContain("flex-wrap: wrap;");
    expect(ruleOf(css, ".births-rest::before")).toContain('content: "";');
    expect(ruleOf(css, ".birth-lot")).toContain("flex: none;");
    expect(ruleOf(css, ".births-left")).toContain("flex: none;");
  });
});
