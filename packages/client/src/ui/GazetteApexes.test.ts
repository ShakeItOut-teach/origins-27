import type { ApexEntry } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ApexJournal, GazetteHeadline } from "./GazetteApexes";

const words = (html: string): string => html.replace(/<[^>]*>/g, " ").replace(/ +/g, " ");

const APEXES: readonly ApexEntry[] = [
  { name: "Humanus 9", lineage: "pterosaur", day: 24, place: 1, me: false },
  { name: "Ma lignée", lineage: "ankylosaur", day: 25, place: 30, me: true },
];

describe("le journal des APEX à la Gazette (BP-04)", () => {
  it("chaque lignée sortie des eaux, dans l'ordre : place, gravure, nom, lignée, jour", () => {
    const html = renderToStaticMarkup(createElement(ApexJournal, { lang: "fr", apexes: APEXES }));
    expect(html.match(/data-testid="gazette-apex"/g)).toHaveLength(2);
    expect(html).toContain('src="/apex/pterosaur.webp"');
    expect(html).toContain('src="/apex/ankylosaur.webp"');
    const text = words(html);
    expect(text).toContain("1\u02B3\u1D49 Humanus 9 Ptérosaure Jour 24");
    expect(text).toContain("30\u1D49 Vous Ankylosaure Jour 25");
    expect(text.indexOf("Humanus 9")).toBeLessThan(text.indexOf("Vous"));
    // La ligne du joueur est appuyée, et ne le dit pas par la couleur seule : « Vous » (G-57).
    expect(html).toContain("apex-journal-row is-me");
  });

  it("personne encore sur la terre ferme : une phrase le dit", () => {
    const html = renderToStaticMarkup(createElement(ApexJournal, { lang: "fr", apexes: [] }));
    expect(words(html)).toContain("Aucune lignée n’a encore pris pied sur la terre ferme.");
    expect(html).not.toContain('data-testid="gazette-apex"');
  });
});

describe("le tournoi des APEX annoncé au journal (ADR 0111)", () => {
  it("sous le journal des APEX, qu'il y ait déjà des APEX ou non", () => {
    for (const apexes of [APEXES, []]) {
      const html = renderToStaticMarkup(createElement(ApexJournal, { lang: "fr", apexes }));
      expect(words(html)).toContain(
        "À la fermeture, les APEX du monde s’affrontent au tournoi des APEX, chacun contre tous les autres.",
      );
    }
  });
});

describe("la une de la Gazette", () => {
  it("un APEX du jour fait la une, avec la gravure de sa lignée", () => {
    const html = renderToStaticMarkup(
      createElement(GazetteHeadline, {
        lang: "fr",
        headline: { kind: "apexLanded", name: "Humanus 9", lineage: "pterosaur", me: false },
        land: false,
      }),
    );
    expect(html).toContain('src="/apex/pterosaur.webp"');
    expect(words(html)).toContain("Nouvel APEX : Humanus 9 prend pied sur la terre ferme");
  });

  it("la une du joueur dit « votre lignée » ; une autre nouvelle n'a pas de gravure", () => {
    const mine = renderToStaticMarkup(
      createElement(GazetteHeadline, {
        lang: "en",
        headline: { kind: "apexLanded", name: "X", lineage: "ankylosaur", me: true },
        land: false,
      }),
    );
    expect(words(mine)).toContain("New APEX: your lineage sets foot on dry land");
    const calm = renderToStaticMarkup(
      createElement(GazetteHeadline, { lang: "fr", headline: null, land: false }),
    );
    expect(calm).not.toContain("<img");
  });
});
