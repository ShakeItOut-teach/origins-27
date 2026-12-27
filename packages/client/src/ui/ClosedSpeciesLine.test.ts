import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { translate } from "../game/text";
import { ClosedSpeciesLine } from "./ClosedSpeciesLine";

it("au podium, le nom d'un joueur porte la classe qui le garde droit et le fait passer à la ligne", () => {
  const html = renderToStaticMarkup(
    createElement(ClosedSpeciesLine, {
      t: (key) => translate("fr", key),
      lang: "fr",
      species: {
        ...{ name: "Mirtal", banner: null, landed: false, landedDay: null, lineage: null },
        ...{ families: [], mutations: [], zone: 0, nucleus: 1, power: 1, cell: 1, kills: 0 },
      },
      world: 1,
      place: "I",
    }),
  );
  expect(html).toContain('<p class="species-name closing-name">Mirtal</p>');
});
