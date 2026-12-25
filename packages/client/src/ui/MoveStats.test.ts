// La mesure du déménagement vers la nouvelle adresse (ADR 0132), sur l'écran du gardien.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { guardScreenText } from "../game/guardText";
import type { GuardKey } from "../game/guardText";
import { readMoveStats } from "../game/move-stats";
import { MoveStatsList } from "./MoveStats";

const t = (key: GuardKey): string => guardScreenText("fr", key);

describe("la mesure du déménagement", () => {
  it("se relit champ par champ ; un champ absent ou faux vaut zéro", () => {
    expect(readMoveStats({ donne: 4, parti: "3", meme: 1, conflit: null, autre: 9 })).toEqual({
      given: 4,
      moved: 3,
      same: 1,
      conflict: 0,
      expired: 0,
    });
    expect(readMoveStats(null)).toBeNull();
    expect(readMoveStats([1, 2])).toBeNull();
  });

  it("une ligne par issue, sur l'écran du gardien", () => {
    const moves = { given: 7, moved: 5, same: 1, conflict: 2, expired: 3 };
    const html = renderToStaticMarkup(createElement(MoveStatsList, { t, moves }));
    expect(html).toContain('data-testid="stats-move"');
    expect(html).toContain(t("stats.move.title"));
    for (const value of [7, 5, 1, 2, 3])
      expect(html).toContain(`<strong>${String(value)}</strong>`);
    expect(html).toContain(t("stats.move.conflict"));
  });

  it("rien si le serveur ne l'a pas dite", () => {
    expect(renderToStaticMarkup(createElement(MoveStatsList, { t, moves: null }))).toBe("");
  });
});
