import { ZONE_COUNT, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, ORGANELLE_IDS } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { setScience } from "../game/text";
import { ApexDeparture } from "./ApexRace";

afterEach(() => {
  setScience(true);
});

const LEVEL = BALANCE.apex.allBuildingsLevel;
const RICH = { sugar: 1e15, bricks: 1e15, proteins: 1e15 };

/** La course ouverte, tout en haut des eaux, chaque organite au niveau de l'APEX, puis `patch`. */
function racer(patch: Partial<PlayerState> = {}, levels: Partial<PlayerState["organelles"]> = {}) {
  const base = createPlayer(3, 0, 1000);
  const all = Object.fromEntries(ORGANELLE_IDS.map((id) => [id, LEVEL]));
  return {
    ...base,
    tier: BALANCE.apex.tier,
    zone: ZONE_COUNT - 1,
    resources: RICH,
    ...patch,
    organelles: { ...base.organelles, ...all, ...levels },
  };
}

const departure = (state: PlayerState): string =>
  renderToStaticMarkup(
    createElement(ApexDeparture, {
      state,
      lang: "fr",
      onOrder: () => true,
      onOpenStore: () => undefined,
    }),
  );
const words = (html: string): string => html.replace(/<[^>]*>/g, "");

describe("la jauge de l'APEX, au-dessus du bouton (BP-04)", () => {
  it("une marque par organite, pleine pour chacun au niveau, et le compte en chiffres", () => {
    setScience(false);
    const html = departure(racer({}, { wall: 9, golgi: 3 }));
    const total = ORGANELLE_IDS.length;
    expect(html.match(/class="apex-gauge-mark[ "]/g)).toHaveLength(total);
    expect(html.match(/apex-gauge-mark is-done/g)).toHaveLength(total - 2);
    expect(words(html)).toContain(`Organites au niveau ${String(LEVEL)}`);
    expect(words(html)).toContain(`${String(total - 2)} sur ${String(total)}`);
    expect(html).toContain(`aria-valuenow="${String(total - 2)}"`);
  });

  it("tout au niveau : la jauge pleine", () => {
    const total = ORGANELLE_IDS.length;
    expect(departure(racer()).match(/apex-gauge-mark is-done/g)).toHaveLength(total);
  });
});

describe("la sortie des eaux, collée en bas (ADR 0085, G-13, G-20)", () => {
  it("tout est prêt : le prix et le bouton allumé, sans refus", () => {
    const html = departure(racer());
    expect(html).toContain('data-testid="apex-cost-sugar"');
    expect(html).toContain('data-testid="apex-cost-time"');
    expect(html).not.toContain("disabled");
    expect(html).not.toContain('data-testid="apex-status"');
  });

  it("un organite manque : le bouton s'éteint, la jauge dit pourquoi, les ressources attendent", () => {
    const html = departure(racer({ resources: { sugar: 0, bricks: 0, proteins: 0 } }, { wall: 9 }));
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*data-testid="apex-go"/);
    expect(html.indexOf("apex-gauge")).toBeLessThan(html.indexOf("apex-go"));
    expect(html).not.toContain('data-testid="missing-brief"');
  });

  it("la zone retient : elle est dite d'abord", () => {
    const html = departure(racer({ zone: ZONE_COUNT - 2 }, { wall: 9 }));
    expect(words(html)).toContain("Il faut d’abord atteindre la zone éclairée.");
    expect(html).toMatch(/<button[^>]*disabled=""/);
  });

  it("des ressources manquent : le bouton s'éteint, et ce qui manque est compté", () => {
    const html = departure(racer({ resources: { sugar: 0, bricks: 0, proteins: 0 } }));
    expect(html).toMatch(/<button[^>]*disabled=""/);
    expect(html).toContain('data-testid="missing-brief"');
  });
});
