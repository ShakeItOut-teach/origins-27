import { createPlayer, newHeroes, partyOf } from "@o27/core";
import type { Heroes, PlayerState } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { translate } from "../game/text";
import { DefenseView } from "./DefenseView";
import { HeroSheetBody } from "./HeroSheetBody";

const OWN = { level: 1, stars: 0, experience: 0 };
const ATTACKER = "heros-limule";
const GUARD = "heros-tiktaalik";

function withHeroes(patch: Partial<Heroes>, tier = 8): PlayerState {
  const base = createPlayer(7, 0, 1000);
  const troops = partyOf({ hunter: 30 });
  return { ...base, tier, troops, heroes: { ...newHeroes(), ...patch } };
}

const defense = (state: PlayerState): string =>
  renderToStaticMarkup(
    createElement(DefenseView, {
      ...{ state, lang: "fr", incoming: null, onOrder: () => true, onChests: () => undefined },
    }),
  );

const sheet = (state: PlayerState, hero: typeof ATTACKER | typeof GUARD): string =>
  renderToStaticMarkup(
    createElement(HeroSheetBody, {
      ...{ state, lang: "fr", hero, onChests: () => undefined },
      send: () => ({ ok: false, error: "tier" }) as never,
    }),
  );

describe("la place du défenseur, à la Paroi, dit son chemin (G-38)", () => {
  it("sans héros qui y va : vers les coffres ; avec : la rangée", () => {
    const none = defense(withHeroes({ owned: { [ATTACKER]: OWN } }));
    expect(none).toContain(translate("fr", "hero.toChests"));
    expect(none).not.toContain('data-testid="strip-defense"');
    const one = defense(withHeroes({ owned: { [GUARD]: OWN } }));
    expect(one).toContain(`data-testid="strip-defense-${GUARD}"`);
    expect(one).not.toContain(translate("fr", "hero.toChests"));
  });
});

describe("la fiche d'un héros trouvé dit où il sert, sans le placer (ADR 0280)", () => {
  it("la marche qu'il mène, ou la Défense qu'il garde", () => {
    const owned = { [ATTACKER]: OWN, [GUARD]: OWN };
    const state = withHeroes({ owned, offense: ATTACKER, defense: GUARD });
    expect(sheet(state, ATTACKER)).toContain('aria-label="Mène la marche 1"');
    expect(sheet(state, GUARD)).toContain("En place\u00a0: défensif");
    for (const hero of [ATTACKER, GUARD] as const)
      expect(sheet(state, hero)).not.toContain("<button");
  });

  it("rien avant que les marches et la Paroi existent (F-03)", () => {
    const owned = { [ATTACKER]: OWN, [GUARD]: OWN };
    const early = withHeroes({ owned, offense: ATTACKER, defense: GUARD }, 3);
    expect(sheet(early, ATTACKER)).not.toContain("hero-placed");
    expect(sheet({ ...early, tier: 4 }, GUARD)).not.toContain("hero-placed");
  });
});
