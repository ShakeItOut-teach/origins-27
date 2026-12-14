import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { AttackBand, AttackSheet } from "./AttackBand";

const t = (lang: Lang) => (key: Parameters<typeof translate>[1]) => translate(lang, key);
const band = (lang: Lang) =>
  renderToStaticMarkup(
    createElement(AttackBand, { at: 312_000, now: 0, lang, t: t(lang), onOpen: () => undefined }),
  );

describe("la bande de l'attaque (ADR 0102, choix 14A)", () => {
  it("un bouton : le pictogramme d'alerte, la phrase, le temps qui reste", () => {
    const html = band("fr");
    expect(html).toMatch(/<button type="button" class="attack-band" data-testid="attack-band">/);
    expect(html).toContain("<svg");
    expect(html).toContain(`<strong>${translate("fr", "alarm.attack")}</strong>`);
    expect(html).toContain('<span class="attack-band-left">5 min 12</span>');
  });

  it("le lecteur d'écran l'entend, et en anglais aussi", () => {
    expect(band("fr")).toMatch(/role="alert">Une attaque approche</);
    expect(band("en")).toContain("An attack is coming");
  });
});

describe("la fiche de l'attaque (ADR 0102, choix 16A)", () => {
  it("une ligne par chose sue, le temps en chiffres", () => {
    const html = renderToStaticMarkup(
      createElement(AttackSheet, {
        at: 312_000,
        now: 0,
        who: "Vorticelle",
        lang: "fr",
        t: t("fr"),
        onClose: () => undefined,
      }),
    );
    expect(html).toContain('data-testid="attack-sheet"');
    expect(html).toContain("<dt>Qui</dt><dd>Vorticelle</dd>");
    expect(html).toContain('<dt>Arrivée</dt><dd class="attack-number">5 min 12</dd>');
  });
});
