import { APEX_ORGANELLES, ZONE_COUNT, createPlayer } from "@o27/core";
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
    const html = departure(racer({}, { wall: 9, receptor: 3 }));
    const total = APEX_ORGANELLES.length;
    expect(html.match(/class="apex-gauge-mark[ "]/g)).toHaveLength(total);
    expect(html.match(/apex-gauge-mark is-done/g)).toHaveLength(total - 2);
    expect(words(html)).toContain(`Organites au niveau ${String(LEVEL)}`);
    expect(words(html)).toContain(`${String(total - 2)} sur ${String(total)}`);
    expect(html).toContain(`aria-valuenow="${String(total - 2)}"`);
  });

  it("tout au niveau : la jauge pleine", () => {
    const total = APEX_ORGANELLES.length;
    expect(departure(racer()).match(/apex-gauge-mark is-done/g)).toHaveLength(total);
  });
});

describe("le point or du départ se pose sur son bouton (ADR 0177)", () => {
  it("allumé quand tout est prêt, comme sur l'onglet ; éteint dès qu'il manque quelque chose", () => {
    const dot = (state: PlayerState): boolean =>
      departure(state).includes('data-testid="apex-go-dot"');
    expect(dot(racer())).toBe(true);
    expect(dot(racer({}, { wall: 9 }))).toBe(false);
    expect(dot(racer({ resources: { ...RICH, bricks: 0 } }))).toBe(false);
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

  it("au téléphone, sans défiler : le bloc collé nomme les premiers organites qui manquent", () => {
    setScience(false);
    const html = departure(racer({}, { wall: 9, receptor: 3, cilia: LEVEL - 1 }));
    // Le moins avancé d'abord, en liens vers leur fiche ; les autres comptés.
    expect(words(html)).toContain("Il vous manque\u00A0: Récepteurs 20, Paroi 20 et un autre");
    expect(html).toContain('data-testid="need-receptor"');
    expect(html).toContain('data-testid="need-wall"');
    expect(html).not.toContain('data-testid="need-cilia"');
    // Le refus se lit avant le bouton (G-13).
    expect(html.indexOf("missing-buildings")).toBeLessThan(html.indexOf("apex-go"));
    // Deux manquent : les deux nommés, rien de compté.
    const two = words(departure(racer({}, { wall: 9, receptor: 3 })));
    expect(two).toContain("Il vous manque\u00A0: Récepteurs 20, Paroi 20");
    expect(two).not.toContain("autre");
    // Tout au niveau : rien à nommer.
    expect(departure(racer())).not.toContain("missing-buildings");
  });

  it("la première recherche manque : la page mène à elle, sans nommer le Spliceosome (F-03, G-38)", () => {
    const html = departure(racer({ troopRank: 1 }, { spliceosome: 0 }));
    expect(html).toContain('data-testid="rank-path-2"');
    expect(html).not.toMatch(/spliceosome/i);
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*data-testid="apex-go"/);
    const open = departure(racer({ troopRank: 2 }, { spliceosome: 0 }));
    expect(words(open)).toContain("Spliceosome 20");
    expect(open).not.toContain("rank-path-");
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
