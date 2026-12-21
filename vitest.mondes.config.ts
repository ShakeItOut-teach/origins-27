import { defineConfig } from "vitest/config";

// Les dates de la saison rejouées dans plusieurs mondes (ADR 0142) : une saison entière par
// rythme et par monde, trop long pour `pnpm check`. La CI les lance dans un travail à part
// (`pnpm test:mondes`), en même temps que les autres vérifications. Ce fichier fait partie de
// la barrière : le modifier demande un ADR.
//
// Chaque saison n'est jouée qu'une fois (ADR 0145) : les huit fichiers `graine-N.test.ts` jouent
// leur monde en parallèle et laissent ses mesures dans un dossier neuf à chaque course ; puis
// `equilibre.test.ts`, dans le groupe suivant, en prend la médiane sans rejouer aucune saison.
// Le dossier est créé et retiré par la mise en place de la course (`globalSetup`, une seule
// fois pour les deux projets), même si un monde échoue ou si la course est filtrée.

export default defineConfig({
  test: {
    env: { TZ: "UTC" },
    globalSetup: ["./packages/bots/mondes/course.ts"],
    testTimeout: 60_000,
    projects: [
      {
        extends: true,
        test: { name: "mondes", include: ["packages/bots/mondes/graine-*.test.ts"] },
      },
      {
        extends: true,
        test: {
          name: "equilibre",
          include: ["packages/bots/mondes/equilibre.test.ts"],
          sequence: { groupOrder: 1 },
        },
      },
    ],
  },
});
