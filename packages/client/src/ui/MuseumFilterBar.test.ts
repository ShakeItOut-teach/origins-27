import type { MuseumPlate } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { NO_FILTER } from "../game/museumFilter";
import type { MuseumFilter } from "../game/museumFilter";
import { MuseumFilterBar } from "./MuseumFilterBar";

const JAN = Date.UTC(2027, 0, 4, 12);
const FEB = Date.UTC(2027, 1, 1, 12);

const plate = (season: number): MuseumPlate => ({
  season,
  name: "Espèce",
  cousin: "",
  rank: 3,
  of: 500,
  league: 1,
  lineage: "",
  place: 0,
  crisis: "",
});

const html = (
  plates: readonly MuseumPlate[],
  filter: MuseumFilter = NO_FILTER,
  lang: "fr" | "en" = "fr",
): string =>
  renderToStaticMarkup(
    createElement(MuseumFilterBar, { plates, filter, lang, onChange: () => undefined }),
  );

describe("la barre du filtre du Muséum (QV-17)", () => {
  it("rien à trier sous deux planches : pas de barre", () => {
    expect(html([])).toBe("");
    expect(html([plate(JAN)])).toBe("");
  });

  it("une pastille par saison et par stade ; celles du filtre sont allumées", () => {
    const shown = html([plate(JAN), plate(FEB)], { season: FEB, stage: "land" });
    expect(shown).toContain("Toutes les saisons");
    expect(shown).toContain("février 2027");
    expect(shown).toContain("janvier 2027");
    expect(shown).toContain("Sorties des eaux");
    expect(shown).toContain("Restées dans l’eau");
    expect(shown.match(/aria-pressed="true"/g)).toHaveLength(2);
    expect(shown).toMatch(/aria-pressed="true"[^>]*>février 2027/);
    expect(html([plate(JAN), plate(FEB)], NO_FILTER, "en")).toContain("All seasons");
  });
});
