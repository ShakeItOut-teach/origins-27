import { DAY_MS, MICRO, applyOrder, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, ORGANELLE_IDS } from "@o27/data";
import type { Order, OrganelleId } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { setScience } from "../game/text";
import { RankResearch } from "./RankResearch";

/**
 * Au Réticulum, les rangs des cellules filles (lot 3, ADR 0104, décision 6B) : le rang acquis,
 * le rang suivant avec ce qu'il demande et son bouton, ou la recherche en cours.
 */
const SEASON = 1_800_000_000_000;
const HOUR_MS = 3_600_000;

afterEach(() => {
  setScience(true);
});

/** Un joueur du palier 8, ses organites ouverts au niveau donné. */
function player(level: number, rich = true): PlayerState {
  const base = createPlayer(7, SEASON, SEASON + 4 * DAY_MS + HOUR_MS, { worldSeed: 27, slot: 4 });
  const levels = Object.fromEntries(
    ORGANELLE_IDS.map((id) => [id, BALANCE.organelles[id].tier <= 8 ? level : 0]),
  ) as Record<OrganelleId, number>;
  const amount = rich ? 10 ** 6 * MICRO : 0;
  return {
    ...base,
    boostMs: 0,
    startBoostMs: 0,
    tier: 8,
    organelles: { ...levels, nucleus: Math.max(1, level) },
    resources: { sugar: amount, bricks: amount, proteins: amount },
  };
}

const render = (state: PlayerState, onOrder: (order: Order) => boolean = () => true): string =>
  renderToStaticMarkup(
    createElement(RankResearch, { state, lang: "fr", onOrder, onOpenStore: () => undefined }),
  );
const words = (html: string): string => html.replace(/<[^>]*>/g, "");
const goButton = (html: string): string =>
  /<button[^>]*data-testid="rank-research-go"[^>]*>/.exec(html)?.[0] ?? "";

describe("les rangs des cellules filles, au Réticulum", () => {
  it("dit le rang acquis, sur une étiquette, et le rang suivant avec ses cellules filles", () => {
    setScience(false);
    const html = render(player(1));
    expect(words(html)).toContain("Niveau acquis\u00A0: 1");
    expect(html).toContain('class="rank-research-tag is-rank-1">1<');
    expect(words(html)).toContain("Niveau 2");
    // Le niveau suivant porte l'étiquette à sa couleur (ADR 0107).
    expect(html).toContain('class="rank-research-tag is-rank-2">2<');
    expect(words(html)).toContain("Venimeuse");
  });

  it("des organites trop bas : chacun nommé en lien, avec son niveau ; le bouton éteint", () => {
    setScience(false);
    const html = render(player(1));
    expect(words(html)).toMatch(/Il vous manque\s: .*Réticulum 4/);
    expect(html).toContain('data-testid="need-reticulum"');
    expect(html).toContain('data-testid="need-nursery"');
    expect(goButton(html)).toContain('disabled=""');
    expect(words(html)).toContain("Rechercher le niveau 2");
  });

  it("tout au bon niveau : le prix, la durée, et le bouton qui envoie la recherche", () => {
    const html = render(player(4));
    expect(html).not.toContain('data-testid="missing-buildings"');
    expect(goButton(html)).not.toContain("disabled");
    expect(goButton(html)).toContain('class="button button-small button-quiet"');
    expect(html).toContain("cost-time");
  });

  it("pauvre : le bouton éteint, et ce qui manque est dit", () => {
    const html = render(player(4, false));
    expect(goButton(html)).toContain('disabled=""');
    expect(html).toContain('data-testid="missing-hint"');
  });

  it("une recherche en cours : son rang et le temps qui reste, plus de bouton", () => {
    const start = player(4);
    const result = applyOrder(start, { type: "researchRank" }, start.now);
    if (!result.ok) throw new Error(result.error);
    const html = render(result.state);
    expect(words(html)).toContain("Recherche du niveau 2 en cours");
    expect(html).toContain('class="rank-research-timer"');
    expect(html).not.toContain('data-testid="rank-research-go"');
    expect(html).not.toContain('data-testid="boost');
  });

  it("une recherche en cours et une réserve : l'heure et « Finir », sous le temps qui reste", () => {
    const start = { ...player(8), troopRank: 2, boostMs: 40 * HOUR_MS };
    const result = applyOrder(start, { type: "researchRank" }, start.now);
    if (!result.ok) throw new Error(result.error);
    const html = render(result.state);
    expect(html.indexOf('data-testid="boost-rankResearch"')).toBeGreaterThan(
      html.indexOf('class="rank-research-timer"'),
    );
    expect(html).toContain('data-testid="boost-whole-rankResearch"');
    expect(words(html)).toContain("Finir");
    expect(html).not.toContain('data-testid="undo');
    const offered = { tier: BALANCE.boost.tier - 1, startBoostMs: HOUR_MS };
    expect(render({ ...result.state, ...offered })).not.toContain("boost");
  });

  it("tous les rangs acquis : il le dit, sans rien à rechercher", () => {
    const html = render({ ...player(20), troopRank: 5 });
    expect(words(html)).toContain("Tous les niveaux sont acquis.");
    expect(html).not.toContain('data-testid="rank-next"');
  });
});

/** La feuille telle qu'elle est écrite (le client n'a pas les types de Node). */
const sheet = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process
  .getBuiltinModule("node:fs")
  .readFileSync(new URL("./RankResearch.css", import.meta.url), "utf8");

describe("l'étiquette du niveau (F-11)", () => {
  it("son chiffre est sombre sur les teintes claires des cinq rangs, comme les cellules filles", () => {
    const tag = sheet.slice(
      sheet.indexOf(".rank-research-tag {"),
      sheet.indexOf("}", sheet.indexOf(".rank-research-tag {")),
    );
    expect(tag).toContain("color: var(--on-light);");
    const five = sheet.slice(sheet.indexOf(".rank-research-tag.is-rank-5 {"));
    expect(five.slice(0, five.indexOf("}"))).not.toContain("color:");
  });
});
