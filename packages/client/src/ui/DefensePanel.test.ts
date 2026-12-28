import type { PlayerState } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { duel, raid, sent, troopPlayer } from "../game/sorties.fixture";
import { fillText, formatDuration, translate } from "../game/text";
import type { Lang } from "../game/text";
import { DefensePanel } from "./DefensePanel";

const html = (state: PlayerState, lang: Lang = "fr"): string =>
  renderToStaticMarkup(createElement(DefensePanel, { state, lang, onOrder: () => true }));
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

describe("le bouclier de nuit, dans la rubrique Défense (ADR 0240)", () => {
  const HOUR = 3_600_000;
  const minuteOf = (at: number): number => Math.floor((at % (24 * HOUR)) / 60_000);
  const now = Date.UTC(2026, 11, 28, 7, 0);
  const asleep = (hours: number): PlayerState => ({
    ...troopPlayer(),
    now,
    shieldUntil: 0,
    nightStart: minuteOf(now - hours * HOUR),
    nightReadyAt: 0,
  });

  it("sa durée s'écrit « 8 h 30 » en français et en anglais", () => {
    for (const lang of ["fr", "en"] as const) {
      const screen = html(asleep(1), lang);
      expect(screen).toContain(fillText(translate(lang, "label.night"), { t: "8\u00A0h\u00A030" }));
      expect(screen).toContain(
        fillText(translate(lang, "label.nightHint"), { t: "8\u00A0h\u00A030" }),
      );
    }
  });

  it("une nuit jamais réglée : l'écran le dit, sans la promettre", () => {
    const t = "8\u00A0h\u00A030";
    for (const lang of ["fr", "en"] as const) {
      const screen = html({ ...asleep(1), nightStart: null }, lang);
      expect(screen).toContain(fillText(translate(lang, "label.nightNone"), { t }));
      expect(screen).not.toContain(fillText(translate(lang, "label.nightHint"), { t }));
    }
  });

  it("une nuit commencée depuis huit heures protège encore ; depuis huit heures et demie, plus", () => {
    const shield = (state: PlayerState): string | undefined =>
      /class="([^"]*)" data-testid="shield">/.exec(html(state))?.[1];
    expect(shield(asleep(8))).toBe("is-safe");
    expect(shield(asleep(8.5))).toBe("is-exposed");
  });
});
