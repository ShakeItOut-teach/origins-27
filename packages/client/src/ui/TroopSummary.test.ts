import {
  birthUpkeep,
  createPlayer,
  crisisKind,
  netRate,
  productionRate,
  upkeepRate,
  DAY_MS,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { hungerWith, ONE_BIRTH } from "../game/centrosomeView";
import { formatPerHour } from "../game/text";
import { TroopSummary } from "./TroopSummary";

const SEASON = 1_790_000_000_000;

/** Un joueur le jour de la glaciation, avec ses organites à ce niveau et ces chétognathes. */
function inCrisis(level: number, troops: number): PlayerState {
  let worldSeed = 1;
  while (crisisKind(worldSeed) !== "glaciation") worldSeed += 1;
  const at = SEASON + (BALANCE.crisis.day - 1) * DAY_MS + 3_600_000;
  const base = createPlayer(7, SEASON, at, { worldSeed, slot: 4 });
  return {
    ...base,
    tier: BALANCE.crisis.tier,
    organelles: {
      ...base.organelles,
      mitochondrion: level,
      nucleus: level,
      vacuole: level,
      wall: level,
    },
    troops: { ...base.troops, chaetognath: troops },
  };
}

const html = (state: PlayerState) =>
  renderToStaticMarkup(
    createElement(TroopSummary, {
      ...{ state, lang: "fr", hunger: hungerWith(state, null, ONE_BIRTH, "fr") },
      legend: {
        ...{ open: false, id: "aide", button: { current: null }, panel: { current: null } },
        toggle: () => undefined,
      },
    }),
  );

describe("l'en-tête du Centrosome : les cellules filles mangent-elles trop ?", () => {
  it("pendant la crise, il le dit dès que le gain net de sucre passe sous zéro (règle F-01)", () => {
    // 450 chétognathes (400 avant l'ADR 0145) : la crise frappe d'autant plus fort que le joueur
    // est haut au classement ; avec les armées des organismes simulés relevées, 400 ne le placent
    // plus assez haut pour que la crise fasse passer son gain sous zéro.
    const state = inCrisis(20, 450);
    // L'entretien reste sous la production : seule la crise fait passer le gain sous zéro.
    expect(upkeepRate(state)).toBeLessThan(productionRate(state, "sugar"));
    expect(netRate(state, "sugar")).toBeLessThan(0);
    expect(html(state)).toMatch(/is-missing[^>]*aria-label="[^"]*plus que la production"/);
    expect(html(state)).toContain('data-icon="famine"');
  });

  it("très grande, la faim s'abrège à l'écran et se dit en entier", () => {
    const vast = inCrisis(20, 90_000);
    const said = formatPerHour(birthUpkeep(vast, null, 0).perHour, "fr");
    expect(html(vast)).toContain(`−${said}\u00A0/\u00A0h, plus que la production"`);
    expect(html(vast)).toMatch(/<\/svg>−[\d,]+[kM]\u00A0\/\u00A0h</);
  });

  it("sans cellule fille, aucun entretien en tête", () => {
    expect(html(inCrisis(20, 0))).not.toContain('data-testid="upkeep"');
    expect(html(inCrisis(20, 50))).toContain('data-testid="upkeep"');
  });

  it("tant que le gain net reste positif, rien n'est dit", () => {
    const state = inCrisis(20, 50);
    expect(netRate(state, "sugar")).toBeGreaterThan(0);
    expect(html(state)).not.toContain("is-missing");
    expect(html(state)).toContain('data-icon="upkeep"');
  });
});
