import type { CheatView } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CheatPanel } from "./CheatPanel";
import { CountDot } from "./CountDot";

/**
 * L'onglet « Triche » d'un gardien (tâche R-142c2) : chaque compte d'un signalement, son rôle
 * dans les pillages, la liste vide et le compte des marques du jour. Jamais un trou `{n}` resté
 * tel quel, jamais un e-mail.
 */
const account = (nom: string | null, role: "profite" | "pille" | null, pillages = 0) => ({
  nom,
  palier: 3,
  zone: 1,
  place: 14,
  monde: 1,
  visiteur: nom === null,
  role,
  pillages,
});

const VIEW: CheatView = {
  signalements: [
    {
      id: 7,
      sorte: "meme_ip_pillages",
      creeLe: Date.UTC(2026, 11, 3, 12, 0),
      comptes: [account("Vorticella", "profite", 4), account(null, "pille", 4)],
    },
    { id: 3, sorte: "meme_ip", creeLe: 0, comptes: [account("Amibe", null)] },
  ],
  marquesDuJour: 2,
};

const render = (view: CheatView, lang: "fr" | "en" = "fr"): string =>
  renderToStaticMarkup(
    createElement(CheatPanel, { view, lang, onDismiss: () => Promise.resolve(true) }),
  );

describe("l'onglet « Triche »", () => {
  it("chaque signalement, ses comptes, leur rôle et le nombre de pillages", () => {
    const html = render(VIEW);
    expect(html).toContain(">Même adresse IP et pillages</h3>");
    expect(html).toContain(">Même adresse IP</h3>");
    expect(html).toContain("<strong>Vorticella</strong>");
    expect(html).toContain("<strong>Sans nom</strong>");
    expect(html).toContain("profite · 4 pillages");
    expect(html).toContain("pillé · 4 pillages");
    expect(html.match(/>Pas de triche</g)).toHaveLength(2);
    expect(html).not.toContain("cheat-empty");
  });

  it("chaque carte a son nom, et son bouton n'est pas le bouton principal", () => {
    const html = render(VIEW);
    expect(html).toContain('aria-labelledby="cheat-report-7"');
    expect(html).toContain('id="cheat-report-7"');
    expect(html).toContain('class="button button-quiet button-small"');
  });

  it("la liste vide le dit, et la ligne des marques reste", () => {
    const html = render({ signalements: [], marquesDuJour: 0 });
    expect(html).toContain("Aucun signalement à regarder.");
    expect(html).toContain("Vos visites marquées aujourd’hui : 0");
  });

  it("aucun trou resté tel quel, aucun e-mail, en français comme en anglais", () => {
    for (const lang of ["fr", "en"] as const) {
      const html = render(VIEW, lang);
      expect(html).not.toContain("{n}");
      expect(html).not.toContain("@");
    }
    expect(render(VIEW, "en")).toContain("Your visits marked today: 2");
  });
});

describe("le point rouge qui compte", () => {
  it("un nombre, caché au lecteur d'écran ; rien quand il n'y a rien", () => {
    const dot = (count: number | undefined) =>
      renderToStaticMarkup(createElement(CountDot, { count, lang: "fr", testId: "x" }));
    expect(dot(3)).toContain('aria-hidden="true"');
    expect(dot(3)).toContain(">3<");
    expect(dot(undefined)).toBe("");
  });
});
