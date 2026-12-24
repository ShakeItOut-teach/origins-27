import { DAY_MS, MICRO, advance, applyOrder, createPlayer, seasonDay } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { translate } from "../game/text";
import { AllianceSheet } from "./AllianceSheet";
import type { AlliancePart } from "./AllianceSheet";

const SEASON = 1_800_000_000_000;
/** Les alliances s'ouvrent au jour 9 : la saison a alors huit jours pleins. */
const NOW = SEASON + 10 * DAY_MS + 3_600_000;

function member(): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  return advance(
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
}

function render(part: AlliancePart, patch: Partial<PlayerState>, credits = 0): string {
  const base = member();
  if (base.alliance === null) throw new Error("alliance attendue");
  const alliance = { ...base.alliance, credits };
  return renderToStaticMarkup(
    createElement(AllianceSheet, {
      state: { ...base, alliance, ...patch },
      lang: "fr",
      part,
      onClose: () => undefined,
      onOrder: () => true,
    }),
  );
}

function given(donations: number, junctions: number): Partial<PlayerState> {
  const base = member();
  if (base.alliance === null) throw new Error("alliance attendue");
  return {
    organelles: { ...base.organelles, junctions },
    alliance: { ...base.alliance, donations, day: seasonDay(base, base.now) },
  };
}

const off = (html: string, id: string): boolean =>
  new RegExp(`<button[^>]*disabled=""[^>]*data-testid="${id}"`).test(html);

describe("les technologies de l'alliance", () => {
  it("les technologies : les Jonctions ajoutent leurs dons du jour", () => {
    const most = BALANCE.alliance.donation.perDay;
    const open = render("techs", given(most, 4));
    expect(open).toContain(`${String(most)}\u00A0/\u00A0${String(most + 3)}`);
    expect(open).toContain('data-testid="donate-network"');
    expect(off(open, "donate-network")).toBe(false);
    expect(off(render("techs", given(most + 3, 4)), "donate-network")).toBe(true);
    expect(off(render("techs", given(most, 1)), "donate-network")).toBe(true);
  });
});

describe("« Donner » éteint", () => {
  const rows = (html: string): readonly string[] =>
    html
      .split('data-testid="tech-')
      .slice(1)
      .filter((row) => row.includes('data-testid="donate-'));

  it("Donner éteint dit ce qui manque sous le bouton", () => {
    const poor = rows(
      render("techs", { ...given(0, 1), resources: { sugar: 0, bricks: 1e12, proteins: 0 } }),
    );
    expect(poor.length).toBeGreaterThan(5);
    for (const row of poor) expect(row).toContain('data-testid="missing-brief"');
    const most = BALANCE.alliance.donation.perDay;
    for (const row of rows(render("techs", given(most, 1)))) {
      expect(row).toContain(`Dons aujourd’hui\u00A0: ${String(most)}\u00A0/\u00A0${String(most)}.`);
      expect(row).not.toContain('data-testid="missing-brief"');
    }
    for (const row of rows(render("techs", given(0, 1))))
      expect(row).not.toMatch(/missing-brief|Dons aujourd’hui/);
  });
});

describe("la boutique de l'alliance", () => {
  const item = (html: string, id: string): string =>
    new RegExp(`<button[^>]*data-testid="shop-${id}".*?</button>`).exec(html)?.[0] ?? "";
  const idle = translate("fr", "stock.constructionIdle");
  const { energy } = BALANCE.alliance.shop;

  it("la boutique : un article éteint dit ce qui manque", () => {
    const short = item(render("shop", {}, energy.price - 110), "energy");
    expect(short).toContain('disabled=""');
    expect(short).toContain(translate("fr", "missing.title"));
    expect(short).toMatch(/\D110</);
    const still = render("shop", { construction: null }, 5000);
    expect(item(still, "instant")).toContain('disabled=""');
    expect(item(still, "instant")).toContain(idle);
    const working = render(
      "shop",
      { construction: { organelle: "nursery", toLevel: 2, endsAt: NOW + 60_000, helped: false } },
      5000,
    );
    expect(working).toContain('data-testid="shop-instant"');
    expect(working).not.toContain('disabled=""');
    expect(working).not.toContain(idle);
    expect(working).not.toContain(translate("fr", "missing.title"));
  });
});

describe("la page Entraide de l'alliance", () => {
  it("un seul bouton principal : l'aide à tous est un bouton discret (G-10)", () => {
    const html = renderToStaticMarkup(
      createElement(AllianceSheet, {
        state: member(),
        lang: "fr",
        part: "help",
        onClose: () => undefined,
        onOrder: () => true,
      }),
    );
    // La sorte de chaque bouton, lue sur sa balise, quel que soit l'ordre de ses attributs.
    const tag = (id: string): string =>
      /<button[^>]*>/.exec(
        html.slice(html.lastIndexOf("<button", html.indexOf(`data-testid="${id}"`))),
      )?.[0] ?? "";
    expect(tag("alliance-gift")).toContain('data-kind="main"');
    expect(tag("alliance-help-all")).toContain('data-kind="quiet"');
    expect(html.match(/data-kind="main"/g)).toHaveLength(1);
  });
});

describe("le cadeau du jour porte son point (ADR 0177)", () => {
  it("le point est sur le bouton tant que le cadeau attend, et part avec lui", () => {
    const waiting = render("help", {});
    const button = waiting.slice(waiting.indexOf('data-testid="alliance-gift"'));
    expect(button.slice(0, button.indexOf("</button>"))).toContain("alliance-gift-dot");
    const taken = applyOrder(member(), { type: "claimGift" }, member().now);
    if (!taken.ok) throw new Error(taken.error);
    expect(render("help", taken.state)).not.toContain("alliance-gift-dot");
  });
});

describe("la page Politique de l'alliance", () => {
  it("le chef et les bannières arrivent ensemble (G-51)", () => {
    const html = renderToStaticMarkup(
      createElement(AllianceSheet, {
        state: member(),
        lang: "fr",
        part: "politics",
        onClose: () => undefined,
        onOrder: () => true,
      }),
    );
    const chief = html.indexOf('data-testid="politics"');
    expect(chief).toBeGreaterThan(-1);
    expect(html.indexOf('data-testid="banner-list"')).toBeGreaterThan(chief);
    expect(html).not.toContain("on-demand-wait");
  });
});
