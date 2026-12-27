import {
  FRIEND_ARRIVALS,
  FRIEND_ARRIVAL_GESTURES,
  FRIEND_CHEST_GESTURES,
  FRIEND_ASK_GESTURES,
  FRIEND_LINK_GESTURES,
} from "@o27/data";
import { enGuard as en, frGuard as fr } from "@o27/data/guard";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { readGestures } from "../game/gesture-stats";
import { guardScreenText } from "../game/guardText";
import { GestureStatsList } from "./GestureStats";

function drawn(rows: readonly (readonly [string, number])[]): string {
  const gestures = readGestures(rows.map(([geste, nombre]) => ({ geste, nombre })));
  if (gestures === null) throw new Error("gestes attendus");
  return renderToStaticMarkup(
    createElement(GestureStatsList, { t: (key) => guardScreenText("fr", key), gestures }),
  );
}

describe("les photos de profil sur l'écran du gardien (ADR 0187)", () => {
  it("montre la figure, l'eau et le contour choisis, chacun dans sa liste", () => {
    const html = drawn([
      ["figureHerosLimule", 3],
      ["waterNight", 3],
      ["outlineCuirass", 3],
    ]);
    for (const [list, name] of [
      ["stats-figures", "Limule"],
      ["stats-waters", "Nuit"],
      ["stats-outlines", "Cuirasse"],
    ] as const) {
      const from = html.slice(html.indexOf(`data-testid="${list}"`));
      expect(from.slice(0, from.indexOf("</section>"))).toContain(name);
    }
  });

  it("chaque liste dit sa période de 30 jours, dans les deux langues", () => {
    for (const list of ["figures", "waters", "outlines"] as const) {
      expect(fr[`stats.portrait.${list}`]).toContain("(30 jours)");
      expect(en[`stats.portrait.${list}`]).toContain("(30 days)");
    }
  });

  it("sans photo choisie, aucune des trois listes", () => {
    expect(drawn([["goTo", 1]])).not.toMatch(/stats-(figures|waters|outlines)/);
  });
});

describe("les amis invités sur l'écran du gardien", () => {
  it.each([
    ["six arrivées", FRIEND_ARRIVALS.map((arrival) => FRIEND_ARRIVAL_GESTURES[arrival])],
    ["cinq mesures des coffres", FRIEND_CHEST_GESTURES],
    ["deux mesures des liens", FRIEND_LINK_GESTURES],
    ["trois mesures des demandes", FRIEND_ASK_GESTURES],
  ])("les %s ont leur nom, chacune le sien, dans les deux langues", (_, names) => {
    const html = drawn(names.map((name, i) => [name, 101 + i]));
    const list = html.slice(html.indexOf('data-testid="stats-gestures"'));
    names.forEach((name, i) => {
      expect(list).toContain(
        `<span>${fr[`gesture.${name}`]}</span><strong>${String(101 + i)}</strong>`,
      );
    });
    for (const texts of [fr, en]) {
      expect(new Set(names.map((name) => texts[`gesture.${name}`])).size).toBe(names.length);
    }
  });
});
