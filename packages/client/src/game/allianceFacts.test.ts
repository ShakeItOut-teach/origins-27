import { DAY_MS, MICRO, advance, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AllianceSheet } from "../ui/AllianceSheet";
import { allianceFacts, allianceLegend } from "./allianceFacts";
import { ALLIANCE_ICONS, TAB_ICONS } from "./pageIcons";
import { translate } from "./text";

/**
 * L'entraide de l'alliance en icônes et en chiffres (G-60) : plus d'étiquettes écrites, une
 * icône et son chiffre, la phrase gardée à voix haute ; un « ? » nomme chaque icône, une fois.
 */
const SEASON = 1_800_000_000_000;
/** Les alliances s'ouvrent au jour 9 : la saison a alors huit jours pleins. */
const NOW = SEASON + 10 * DAY_MS + 3_600_000;

function member(points = 12): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  const state = advance(
    {
      ...base,
      tier: 9,
      organelles: { ...base.organelles, nucleus: 6, junctions: 1 },
      resources: { sugar: 100_000 * MICRO, bricks: 100_000 * MICRO, proteins: 100 * MICRO },
      shieldUntil: 0,
      nextRaidAt: NOW + 30 * DAY_MS,
    },
    NOW,
  ).state;
  if (state.alliance === null) throw new Error("alliance attendue");
  return { ...state, alliance: { ...state.alliance, points, credits: 40 } };
}

describe("l'entraide de l'alliance en icônes (G-60)", () => {
  it("le niveau en pilule, puis une icône et son chiffre pour chaque chose", () => {
    const facts = allianceFacts(member(), "fr");
    expect(facts[0]?.parts[0]?.level).toBeGreaterThan(0);
    const icons = facts.flatMap((fact) =>
      fact.parts.flatMap((part) => (part.icon?.kind === "line" ? [part.icon.name] : [])),
    );
    expect(icons).toEqual(["members", "near", "give", "credits", "ally"]);
  });

  it("sous le rang d'officier, la contribution dit aussi ce qu'il faut ; la phrase reste à voix haute", () => {
    const officer = BALANCE.alliance.officerPoints;
    const give = allianceFacts(member(), "fr").find((fact) =>
      fact.parts.some((part) => part.icon?.kind === "line" && part.icon.name === "give"),
    );
    expect(give?.parts[0]?.text).toBe(`12\u00A0/\u00A0${String(officer)}`);
    expect(give?.label).toBe(`Votre contribution\u00A0: 12\u00A0/\u00A0${String(officer)}`);
  });

  it("officier, le fanion le dit, nommé par la légende ; membre, aucun rang écrit", () => {
    const officer = BALANCE.alliance.officerPoints;
    const flag = (state: PlayerState) =>
      allianceFacts(state, "fr").find((fact) =>
        fact.parts.some((part) => part.icon?.kind === "line" && part.icon.name === "officer"),
      );
    expect(flag(member())).toBeUndefined();
    expect(flag(member(officer))?.label).toBe(
      `Votre rang\u00A0: ${translate("fr", "label.officer")}`,
    );
    expect(allianceFacts(member(), "fr").some((fact) => fact.parts.some((part) => part.name))).toBe(
      false,
    );
    expect(allianceLegend(member(officer), "fr").map((entry) => entry.id)).toContain("officer");
  });

  it("aucune icône de l'onglet Alliance ni de ses pages ne reprend celle d'un fait de l'entraide (G-04)", () => {
    const facts = allianceFacts(member(BALANCE.alliance.officerPoints), "fr");
    const shown: readonly string[] = facts.flatMap((fact) =>
      fact.parts.flatMap((part) => (part.icon?.kind === "line" ? [part.icon.name] : [])),
    );
    expect(shown.length).toBeGreaterThan(4);
    for (const icon of [...Object.values(ALLIANCE_ICONS), TAB_ICONS.alliance])
      expect(shown).not.toContain(icon);
  });

  it("sans alliance, rien à montrer", () => {
    expect(allianceFacts({ ...member(), alliance: null }, "fr")).toEqual([]);
  });

  it("la légende nomme le niveau et chaque icône, une seule fois", () => {
    const legend = allianceLegend(member(), "fr");
    expect(legend.map((entry) => entry.id)).toEqual([
      "members",
      "near",
      "give",
      "credits",
      "ally",
      "level",
    ]);
    expect(new Set(legend.map((entry) => entry.text)).size).toBe(legend.length);
  });

  it("l'écran n'écrit plus d'étiquettes : des icônes, des chiffres et un « ? »", () => {
    const html = renderToStaticMarkup(
      createElement(AllianceSheet, {
        state: member(),
        lang: "fr",
        part: "help",
        onClose: () => undefined,
        onOrder: () => true,
      }),
    );
    expect(html).toContain('data-testid="alliance-legend"');
    expect(html).not.toContain(`>${translate("fr", "label.credits")}<`);
    expect(html).not.toContain("<dt>");
    expect(html).toContain(`aria-label="Crédits d’alliance\u00A0: 40"`);
  });
});
