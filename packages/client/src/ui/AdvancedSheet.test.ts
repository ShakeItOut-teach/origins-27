import { DAY_MS, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Lang } from "../game/text";
import { AdvancedSheet, ordinaryPathDone } from "./AdvancedSheet";

/**
 * « Aller plus loin », partie « Évolutions poussées » : sans tirage de saison (RJ-03), les
 * quinze évolutions comptent, dans tous les mondes. Avant, la saison en endormait trois (« / 9 »).
 */
const SEASON = 1_800_000_000_000;
const NOW = SEASON + 20 * DAY_MS;

/** Un joueur du palier 8, dans le monde donné, avec trois évolutions poussées au-delà du 5. */
function player(worldSeed: number): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed, slot: 4 });
  return {
    ...base,
    tier: 8,
    organelles: { ...base.organelles, nucleus: 4 },
    evolutions: { ...base.evolutions, venom: 6, shell: 8, digestion: 5, frugal: 7 },
  };
}

/** La ligne du compte, dans la partie des évolutions. */
function evolutionCount(state: PlayerState, lang: Lang): string {
  const html = renderToStaticMarkup(
    createElement(AdvancedSheet, {
      state,
      lang,
      showEvolutions: true,
      showDrills: false,
      onClose: () => undefined,
      onOpen: () => undefined,
      onResearch: () => undefined,
    }),
  );
  const part = html.slice(html.indexOf('data-testid="advanced-evolutions"'));
  // Par le texte de la ligne, jamais par une classe de style (F-22).
  const line = />((?:Au-delà du niveau|Beyond level) 5[^<]*)</.exec(part);
  return line?.[1] ?? "";
}

describe("« Aller plus loin » compte les quinze évolutions (RJ-03)", () => {
  it("dans tous les mondes, le compte est sur quinze", () => {
    for (const worldSeed of [0, 1, 7, 27, 40]) {
      expect(evolutionCount(player(worldSeed), "fr")).toBe(
        "Au-delà du niveau 5 : 3\u00A0/\u00A015",
      );
    }
  });

  it("en anglais aussi", () => {
    expect(evolutionCount(player(27), "en")).toBe("Beyond level 5: 3\u00A0/\u00A015");
  });
});

describe("« Aller plus loin » nomme le Plasmide, qui exprime les évolutions (ADR 0104)", () => {
  it("le texte des évolutions poussées parle du Plasmide, plus du Noyau", () => {
    const html = renderToStaticMarkup(
      createElement(AdvancedSheet, {
        state: player(27),
        lang: "fr",
        showEvolutions: true,
        showDrills: false,
        onClose: () => undefined,
        onOpen: () => undefined,
        onResearch: () => undefined,
      }),
    );
    const part = html.slice(html.indexOf('data-testid="advanced-evolutions"'));
    expect(part).toMatch(/Le (Plasmide|plasmide) exprime ses évolutions/);
    expect(part).not.toMatch(/Le Noyau exprime/);
  });
});

describe("le chemin ordinaire sans l'Emballeur ni l'Estomac (ADR 0135)", () => {
  it("fini quand les organites ouverts sont au plus haut, même si les deux retirés ne le sont pas", () => {
    const base = { ...player(27), tier: 12 };
    const top = Object.fromEntries(
      Object.entries(BALANCE.organelles).map(([id, rules]) => [id, rules.maxLevel]),
    ) as PlayerState["organelles"];
    const state = { ...base, organelles: { ...top, golgi: 1, lysosome: 0 } };
    expect(ordinaryPathDone(state)).toBe(true);
    const short = { ...state, organelles: { ...state.organelles, vacuole: 1 } };
    expect(ordinaryPathDone(short)).toBe(false);
  });
});

describe("« Aller plus loin » sans caractère-dessin (G-03)", () => {
  it("ses liens sont des mots soulignés, sans flèche écrite en texte", () => {
    for (const lang of ["fr", "en"] as const) {
      const html = renderToStaticMarkup(
        createElement(AdvancedSheet, {
          state: player(27),
          lang,
          showEvolutions: true,
          showDrills: true,
          onClose: () => undefined,
          onOpen: () => undefined,
          onResearch: () => undefined,
        }),
      );
      expect(html).toContain('class="link-button"');
      expect(html).not.toMatch(/[→←↑↓]/u);
    }
  });
});
