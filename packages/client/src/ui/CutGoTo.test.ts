import { oceanRadius } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { coordsRefusal, readCoords } from "../game/coords";
import { translate } from "../game/text";
import { GoToWrong } from "./CutGoTo";

/** Le refus d'« Aller à » (ADR 0143) : il dit toujours ce qui manque (G-38). */
const wrong = (problem: "unreadable" | "outside", lang: "fr" | "en" = "fr"): string =>
  renderToStaticMarkup(createElement(GoToWrong, { lang, wrong: problem }));

describe("« Aller à » refusé", () => {
  it("illisible : l'alerte, et l'exemple à recopier ; la phrase dite à voix haute", () => {
    expect(readCoords("par là")).toEqual({ problem: "unreadable" });
    const html = wrong("unreadable");
    expect(html).toContain('role="alert"');
    expect(html).toContain('data-icon="alert"');
    expect(html).toContain(translate("fr", "cut.coordsExample"));
    expect(html).toContain(coordsRefusal("fr", "unreadable"));
  });

  it("hors de l'océan : les distances permises, de 0 au bord", () => {
    const far = String(oceanRadius() + 10);
    expect(readCoords(`${far} E 0 N`)).toEqual({ problem: "outside" });
    const html = wrong("outside");
    expect(html).toContain(`0–${String(oceanRadius())}`);
    expect(html).toContain(coordsRefusal("fr", "outside"));
  });

  it("en anglais aussi, sans accolade oubliée", () => {
    for (const problem of ["unreadable", "outside"] as const) {
      expect(wrong(problem, "en")).not.toMatch(/[{}]/);
    }
  });
});
