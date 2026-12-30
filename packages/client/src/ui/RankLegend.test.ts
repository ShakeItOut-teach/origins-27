import { RANKING_IDS } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { atRank } from "../game/leagueRank.fixture";
import { translate } from "../game/text";
import { heldLegend } from "./legend.fixture";
import { RankLegend } from "./RankLegend";

it.each(RANKING_IDS)("%s : son texte, et les deux parts pour la Puissance seule", (id) => {
  const drawn = (open: boolean) =>
    renderToStaticMarkup(
      createElement(RankLegend, {
        ...{ state: atRank(1), lang: "fr", category: id, legend: heldLegend(open) },
      }),
    );
  const html = drawn(true);
  expect(html).toContain(translate("fr", `ranking.${id}.text`));
  const shares = [...html.matchAll(/data-legend="(mine-\w+)"/g)].map(([, one]) => one);
  expect(shares).toEqual(id === "power" ? ["mine-cell", "mine-troops"] : []);
  expect(drawn(false)).toBe("");
});
