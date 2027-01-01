import { isHeroAway, sortieAt } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { heroName } from "../game/heroView";
import { LEADER, PREYS, at, hunt, sent, trip, troopPlayer } from "../game/sorties.fixture";
import { fillText, formatDuration, translate } from "../game/text";
import { HeroSheetBody } from "./HeroSheetBody";
import { PartyLeader } from "./PartyPicker";

const nothing = (): void => undefined;
const back = (state: PlayerState): string =>
  formatDuration((sortieAt(state, "hunt", at(PREYS, 0))?.returnsAt ?? 0) - state.now, "fr");

const leader = (state: PlayerState): string =>
  renderToStaticMarkup(createElement(PartyLeader, { state, lang: "fr", onOrder: () => true }));

function heroSheet(state: PlayerState): string {
  return renderToStaticMarkup(
    createElement(HeroSheetBody, {
      state,
      lang: "fr",
      hero: LEADER,
      send: () => ({ ok: true as const, state, events: [] }),
      onChests: nothing,
    }),
  );
}

describe("un héros n'est que dans une sortie à la fois (ADR 0161)", () => {
  it("déjà dehors, l'écran de départ dit que ce groupe part sans lui", () => {
    const out = sent(troopPlayer(), hunt(0));
    expect(isHeroAway(out, LEADER)).toBe(true);
    const text = fillText(translate("fr", "hero.leads"), { h: heroName("fr", LEADER) });
    expect(leader(out)).toContain(text);
    expect(leader(out)).toContain(back(out));
    expect(leader(out)).toMatch(/aria-pressed="false"[^>]*disabled=""/);
    expect(leader(troopPlayer())).toMatch(/aria-pressed="true"/);
    expect(leader(troopPlayer())).not.toContain(text);
    expect(leader(troopPlayer())).not.toContain('data-testid="leader-away"');
    expect(leader(sent(troopPlayer(), trip(0)))).not.toContain('data-testid="leader-away"');
  });

  it("sans héros offensif, la rangée attend un choix ; sans aucun héros, pas de rangée", () => {
    const base = troopPlayer();
    const free = leader({ ...base, heroes: { ...base.heroes, offense: null } });
    expect(free).toContain(`data-testid="strip-offense-${LEADER}"`);
    expect(free).not.toContain('aria-pressed="true"');
    expect(leader({ ...base, heroes: { ...base.heroes, owned: {}, offense: null } })).toBe("");
  });

  it("sa fiche dit qu'il est en route, et quand il rentre", () => {
    const out = sent(troopPlayer(), hunt(0));
    expect(heroSheet(out)).toContain(fillText(translate("fr", "hero.away"), { t: back(out) }));
    expect(translate("fr", "hero.away")).not.toContain("ailleurs");
    expect(translate("en", "hero.away")).not.toContain("anywhere else");
    expect(heroSheet(troopPlayer())).not.toContain('data-testid="hero-away"');
  });
});
