import { isHeroAway, sortieAt } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { homeLegend } from "../game/heroFacts";
import { heroName } from "../game/heroView";
import { LEADER, PREYS, at, hunt, sent, trip, troopPlayer } from "../game/sorties.fixture";
import { fillText, formatDuration, translate } from "../game/text";
import { HeroSheetBody } from "./HeroSheetBody";
import { HeroTeam } from "./HeroTeam";
import { PartyLeader } from "./PartyPicker";

const nothing = (): void => undefined;
const back = (state: PlayerState): string =>
  formatDuration((sortieAt(state, "hunt", at(PREYS, 0))?.returnsAt ?? 0) - state.now, "fr");

const leader = (state: PlayerState): string =>
  renderToStaticMarkup(createElement(PartyLeader, { state, lang: "fr", onOrder: () => true }));

function team(state: PlayerState): string {
  return renderToStaticMarkup(
    createElement(HeroTeam, {
      state,
      lang: "fr",
      onOpenHero: nothing,
      onCollection: nothing,
      onChests: nothing,
      onOrder: () => true,
      help: null,
    }),
  );
}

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

  it("l'équipe et sa fiche disent qu'il est en route, et quand il rentre", () => {
    const out = sent(troopPlayer(), hunt(0));
    expect(team(out)).toContain('data-testid="hero-away-offense"');
    expect(team(out)).toContain(back(out));
    expect(heroSheet(out)).toContain(fillText(translate("fr", "hero.away"), { t: back(out) }));
    expect(translate("fr", "hero.away")).not.toContain("ailleurs");
    expect(translate("en", "hero.away")).not.toContain("anywhere else");
    expect(team(troopPlayer())).not.toContain("hero-away-offense");
    expect(heroSheet(troopPlayer())).not.toContain('data-testid="hero-away"');
  });

  it("la légende de l'équipe nomme l'icône du retour quand elle se montre (G-60)", () => {
    const icons = (state: PlayerState): string[] =>
      homeLegend("fr", state, null).map((entry) => entry.id);
    expect(icons(sent(troopPlayer(), hunt(0)))).toContain("homeward");
    expect(icons(troopPlayer())).not.toContain("homeward");
  });
});
