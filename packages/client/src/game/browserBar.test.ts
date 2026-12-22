import { describe, expect, it } from "vitest";
import { descentStops, sceneBar, slideEnded } from "./arrivalScreen";
import type { DescentSlide } from "./arrivalScreen";
import { barEffect, paintBar } from "./browserBar";
import type { BarPage } from "./browserBar";
import { waterToken } from "./tokens";
import type { ColorToken } from "./tokens";

/** Une page d'essai : une balise, et des jetons écrits comme le navigateur les rend. */
function pageWith(tokens: Record<string, string>, meta: { content: string } | null): BarPage {
  return { meta, token: (name) => tokens[name] ?? "" };
}

describe("la barre du navigateur prend la couleur d'un jeton", () => {
  it("peint la balise de la valeur du jeton, puis rend celle d'avant", () => {
    const meta = { content: "en-tête" };
    const undo = paintBar(pageWith({ "--cut-water-4": " terre" }, meta), "--cut-water-4");
    expect(meta.content).toBe("terre");
    undo();
    expect(meta.content).toBe("en-tête");
  });

  it("un écran après l'autre : chacun rend la couleur qu'il a trouvée", () => {
    const meta = { content: "en-tête" };
    const page = pageWith({ "--cut-water-4": "terre", "--cut-water-0": "fond" }, meta);
    const first = paintBar(page, "--cut-water-4");
    first();
    const second = paintBar(page, "--cut-water-0");
    expect(meta.content).toBe("fond");
    second();
    expect(meta.content).toBe("en-tête");
  });

  it("un jeton sans valeur, ou une page sans balise, ne change rien", () => {
    const meta = { content: "en-tête" };
    paintBar(pageWith({}, meta), "--absent")();
    expect(meta.content).toBe("en-tête");
    expect(() => {
      paintBar(pageWith({ "--bar": "en-tête" }, null), "--bar")();
    }).not.toThrow();
  });
});

/** Les paliers que la descente donne à lire, l'un après l'autre, glissement par glissement. */
function landings(count: number): number[] {
  let slide: DescentSlide | null = { at: 1, landed: 0 };
  const read: number[] = [];
  while (slide !== null) {
    read.push(slide.landed);
    slide = slideEnded(slide, count);
  }
  return read;
}

describe("pendant l'arrivée, la barre prend l'eau du haut de l'écran", () => {
  it("la descente donne elle-même sa couleur, palier par palier", () => {
    expect(sceneBar("descent")).toBeNull();
  });

  it("pendant un glissement, se lit le palier d'où l'eau part : il couvre encore le haut", () => {
    const count = descentStops().length;
    let slide: DescentSlide = { at: 1, landed: 0 };
    for (let next = slideEnded(slide, count); next !== null; next = slideEnded(slide, count)) {
      // Le palier atteint ne se lit qu'à la fin de son glissement, et l'eau repart vers le suivant.
      expect(next).toEqual({ at: slide.at + 1, landed: slide.at });
      slide = next;
    }
    expect(slide.at).toBe(count - 1);
    expect(landings(count)).toEqual(Array.from({ length: count - 1 }, (_, index) => index));
  });

  it("chaque eau de l'arrivée passe dans la barre, puis l'en-tête revient", () => {
    const stops = descentStops();
    const bars: (ColorToken | null)[] = [
      sceneBar("apex"),
      ...landings(stops.length).map((index) => waterToken(stops[index]?.zone ?? -1)),
      sceneBar("birth"),
    ];
    const values = Object.fromEntries(
      stops.map((stop) => [waterToken(stop.zone), `eau ${String(stop.zone)}`]),
    );
    const meta = { content: "en-tête" };
    const page = (): BarPage => pageWith(values, meta);
    // Comme React : l'effet d'avant est défait avant que le suivant ne peigne.
    let undo: (() => void) | undefined;
    for (const bar of bars) {
      undo?.();
      undo = barEffect(bar, page);
      expect(meta.content).toBe(bar === null ? "en-tête" : values[bar]);
    }
    undo?.();
    expect(meta.content).toBe("en-tête");
  });

  it("sans jeton, l'effet ne touche à rien et n'a rien à défaire", () => {
    const meta = { content: "en-tête" };
    expect(barEffect(null, () => pageWith({ "--bar": "autre" }, meta))).toBeUndefined();
    expect(meta.content).toBe("en-tête");
  });
});
