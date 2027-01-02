import { createPlayer, partyOf } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { PartyPick } from "../game/useParty";
import { declared } from "../game/sheetRules";
import { readSheet } from "../game/tokenSheet.fixture";
import { PartyRows, PartyShortcuts } from "./PartyPicker";

const troops = partyOf({ hunter: 4, armored: 1 });
const state = { ...createPlayer(1, 0, 1000), troops };

const pickOf = (change: Partial<PartyPick> = {}): PartyPick => ({
  party: partyOf({ hunter: 4 }),
  count: 4,
  best: troops,
  mark: null,
  choose: () => undefined,
  take: () => undefined,
  set: () => undefined,
  sent: () => true,
  ...change,
});

const button = (html: string, id: string): string =>
  new RegExp(`<button[^>]*data-testid="${id}"[^>]*>`).exec(html)?.[0] ?? "";

describe("sur une fiche étroite", () => {
  it("le « ? » ne nomme pas les icônes masquées (G-60)", () => {
    const narrow = readSheet("../ui/PartyPicker.css").split(
      "@container send (max-width: 360px)",
    )[1];
    const hidden = /([^{}]*)\{\s*display: none;/.exec(narrow ?? "")?.[1];
    expect(hidden).toContain(".party-shortcuts .line-icon");
    expect(hidden).toContain('.send [data-legend="fit"]');
  });

  it("le troisième raccourci n'est jamais plus étroit que son mot", () => {
    const css = readSheet("../ui/PartyPicker.css");
    const columns = declared(css, ".party-shortcuts[data-just]", "grid-template-columns");
    expect(columns).toBe("1fr 1fr minmax(max-content, 1.5fr)");
  });
});

describe("une ligne par sorte de cellule présente", () => {
  const rows = (counter?: () => number | null): string =>
    renderToStaticMarkup(createElement(PartyRows, { state, lang: "fr", pick: pickOf(), counter }));

  it("son curseur, son nombre à taper et le total ; les absentes ne sont pas là", () => {
    const html = rows();
    expect(html.match(/data-testid="slider-range"/g)).toHaveLength(2);
    expect(html.match(/data-testid="slider-field"/g)).toHaveLength(2);
    expect(html).toContain("/\u00a04<");
    expect(html).toContain("/\u00a01<");
  });

  it("celle qui reste à la maison est éteinte, les autres non", () => {
    expect(rows().match(/data-none=""/g)).toHaveLength(1);
  });

  it("dit son avantage contre la cible, et rien quand elle n'en a pas", () => {
    expect(rows(() => 200)).toContain("×2");
    expect(rows(() => null)).not.toContain('data-testid="party-counter-hunter"');
  });
});

describe("les raccourcis du haut", () => {
  const shortcuts = (pick: PartyPick, just = true): string =>
    renderToStaticMarkup(
      createElement(PartyShortcuts, { lang: "fr", pick, just, why: "La raison." }),
    );

  it("le groupe montré garde son bouton marqué ; réglé à la main, aucun", () => {
    const html = shortcuts(pickOf({ mark: "third" }));
    expect(button(html, "party-third")).toContain('aria-pressed="true"');
    expect(button(html, "party-all")).toContain('aria-pressed="false"');
    expect(shortcuts(pickOf())).not.toContain('aria-pressed="true"');
  });

  it("aucun groupe ne gagne : « Juste assez » s'éteint et dit pourquoi (G-38)", () => {
    const html = shortcuts(pickOf({ best: null }));
    expect(button(html, "forecast-just")).toContain("disabled");
    expect(button(html, "party-all")).not.toContain("disabled");
    const why = /aria-describedby="([^"]+)"/.exec(html)?.[1] ?? "-";
    expect(html).toContain(`id="${why}"`);
    expect(html).toContain("La raison.");
    expect(shortcuts(pickOf())).not.toContain("La raison.");
  });

  it("un envoi sans combat n'a pas de « Juste assez »", () => {
    const html = shortcuts(pickOf({ best: null }), false);
    expect(html).not.toContain('data-testid="forecast-just"');
    expect(html).not.toContain("La raison.");
  });
});
