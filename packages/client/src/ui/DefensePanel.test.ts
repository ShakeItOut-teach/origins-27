import type { PlayerState } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { duel, raid, sent, troopPlayer } from "../game/sorties.fixture";
import { fillText, formatDuration, translate } from "../game/text";
import { DefensePanel } from "./DefensePanel";

const html = (state: PlayerState): string =>
  renderToStaticMarkup(createElement(DefensePanel, { state, lang: "fr", onOrder: () => true }));
const hint = (state: PlayerState): string | undefined =>
  /data-testid="away-hint">([^<]*)</.exec(html(state))?.[1];

describe("le mode absent, dans la rubrique Défense", () => {
  it("une attaque en route : Mode absent éteint, et l'écran dit quand il revient", () => {
    const home = troopPlayer();
    expect(html(home)).not.toMatch(/disabled=""[^>]*data-testid="away"/);
    expect(hint(home)).toBe(translate("fr", "label.awayHint"));
    const away = sent(home, raid(0), raid(1));
    const last = Math.max(...away.sorties.map((out) => out.returnsAt));
    expect(html(away)).toMatch(/disabled=""[^>]*data-testid="away"/);
    expect(hint(away)).toBe(
      fillText(translate("fr", "label.awayBusy"), { t: formatDuration(last - away.now, "fr") }),
    );
  });

  it("un duel dont le résultat tarde : aucun retour promis", () => {
    const sentDuel = duel();
    const late = { ...sentDuel, now: (sentDuel.sorties[0]?.returnsAt ?? 0) + 1000 };
    expect(hint(late)).toBe(translate("fr", "versus.waiting"));
  });
});
