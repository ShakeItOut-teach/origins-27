import { ZONE_COUNT, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, ORGANELLE_IDS } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { setScience } from "../game/text";
import { ApexSheet } from "./ApexSheets";

afterEach(() => {
  setScience(true);
});

const LEVEL = BALANCE.apex.allBuildingsLevel;

function racer(patch: Partial<PlayerState> = {}, levels: Partial<PlayerState["organelles"]> = {}) {
  const base = createPlayer(3, 0, 1000);
  const all = Object.fromEntries(ORGANELLE_IDS.map((id) => [id, LEVEL]));
  return {
    ...base,
    tier: BALANCE.apex.tier,
    zone: ZONE_COUNT - 1,
    ...patch,
    organelles: { ...base.organelles, ...all, ...levels },
  };
}

const sheet = (state: PlayerState): string =>
  renderToStaticMarkup(
    createElement(ApexSheet, {
      state,
      lang: "fr",
      onClose: () => undefined,
      onOrder: () => true,
      onOpenStore: () => undefined,
    }),
  );

describe("la fiche de la course à l'APEX (BP-04)", () => {
  it("nomme chaque organite sous le niveau, en liens, et finit par le départ collé", () => {
    const html = sheet(racer({}, { wall: 9, receptor: 3 }));
    expect(html).toContain('data-testid="need-receptor"');
    expect(html).toContain('data-testid="need-wall"');
    expect(html).toContain("is-columns");
    // La gravure avant le rôle : visible à l'ouverture, au-dessus du départ collé.
    expect(html.indexOf('data-testid="apex-lineage"')).toBeLessThan(html.indexOf("sheet-role"));
    // Le départ est le dernier morceau de la fiche : collé en bas, il ne cache rien après lui.
    expect(html.indexOf('data-testid="apex-arrived"')).toBeLessThan(
      html.indexOf('data-testid="apex-departure"'),
    );
    // Plus de coffre à l'arrivée (ADR 0115) : la fiche ne promet ni place récompensée ni butin.
    expect(html).not.toContain("apex-rewards");
    expect(html).not.toContain("contest-loot");
  });

  it("en route : plus de départ ni de liste, le temps qu'il reste", () => {
    const html = sheet(racer({ apex: { endsAt: 5000, place: 0 } }, { wall: 9 }));
    expect(html).not.toContain("apex-departure");
    expect(html).not.toContain("missing-buildings");
    expect(html).toContain('data-testid="apex-status"');
  });

  it("arrivée : la place, et l'inscription au journal de la Gazette", () => {
    const html = sheet(racer({ apex: { endsAt: 500, place: 3 } }));
    expect(html).toContain("3\u1D49 à sortir des eaux");
    expect(html).toContain("Inscrite au journal de la Gazette");
    expect(html).not.toContain("apex-departure");
  });
});

describe("le tournoi des APEX sur la fiche, avant la fermeture (ADR 0111)", () => {
  it("avant la sortie des eaux : le tournoi de la fermeture, sans promesse sur ce qui y entrera", () => {
    expect(sheet(racer())).toContain(
      "À la fermeture, chaque lignée sortie des eaux affronte toutes les autres au tournoi des APEX.",
    );
  });

  it("sortie des eaux : ses cellules filles et son APEX y entreront tels qu'ils seront", () => {
    const html = sheet(racer({ apex: { endsAt: 0, place: 3 } }));
    expect(html).toContain("Vos cellules filles et votre APEX y entreront");
    expect(html).not.toContain("votre héros");
  });
});
