import type { CheatViewRead } from "@o27/data";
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

const VIEW: CheatViewRead = {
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

const render = (view: CheatViewRead, lang: "fr" | "en" = "fr"): string =>
  renderToStaticMarkup(
    createElement(CheatPanel, {
      view,
      lang,
      onDismiss: () => Promise.resolve(true),
      onJudge: () => Promise.resolve("done" as const),
    }),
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

  it("chaque carte a son nom", () => {
    const html = render(VIEW);
    expect(html).toContain('aria-labelledby="cheat-report-7"');
    expect(html).toContain('id="cheat-report-7"');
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

describe("l'onglet « Triche » d'un serveur de R-142d (R-142d2)", () => {
  const NEW: CheatViewRead = {
    signalements: [
      {
        ...(VIEW.signalements[0] as CheatViewRead["signalements"][number]),
        comptes: [
          {
            ...account("Vorticella", "profite", 4),
            numero: 1,
            pris: 120,
            subi: 0,
            tricheurPossible: true,
          },
          { ...account(null, "pille", 4), numero: 2, pris: 0, subi: 120, tricheurPossible: false },
        ],
      },
    ],
    sanctions: [
      {
        id: 5,
        nom: "Amibe",
        sorte: "avertissement",
        role: "tricheur",
        etat: "en_cours",
        par: "jeu",
        creeLe: 0,
        vue: true,
      },
    ],
    mesures: { ecartes: 1, juges: 1, avertissements: 1, parLeJeu: 1, vues: 1 },
    marquesDuJour: 2,
  };

  it("« Triche » à côté de « Pas de triche », le butin de chaque compte", () => {
    const html = render(NEW);
    expect(html).toContain('data-testid="cheat-judge"');
    expect(html).toContain("butin pris aux autres : 120 · perdu : 0");
    expect(html).toContain("butin pris aux autres : 0 · perdu : 120");
  });

  it("les sanctions et les mesures de la saison", () => {
    const html = render(NEW);
    expect(html).toContain(">Sanctions de la saison</h3>");
    expect(html).toContain("Amibe · avertissement");
    expect(html).toContain(">Mesures de la saison</h4>");
    expect(html).toContain("écartés : 1 · jugés : 1");
    const vide = render({ ...NEW, sanctions: [] });
    expect(vide).toContain("Aucune sanction cette saison.");
  });

  it("un serveur d'avant : ni « Triche », ni butin, ni sanctions", () => {
    const html = render(VIEW);
    expect(html).not.toContain('data-testid="cheat-judge"');
    expect(html).not.toContain("butin");
    expect(html).not.toContain("cheat-sanctions");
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
