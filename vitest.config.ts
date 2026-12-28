import { defineConfig } from "vitest/config";

// Les planchers de couverture sont la règle C-11 du livre de règles (docs/regles) : ils ne
// baissent jamais. Ce fichier fait partie de la barrière : le modifier demande un ADR.
export default defineConfig({
  test: {
    // Les tests tournent à l'heure universelle, comme sur GitHub, même sur un ordinateur réglé
    // à l'heure de Paris (ADR 0060).
    env: { TZ: "UTC" },
    setupFiles: ["packages/client/src/bothLanguages.setup.ts"],
    include: ["packages/*/src/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["packages/*/src/**/*.ts"],
      exclude: ["**/*.test.ts", "**/*.d.ts"],
      reporter: ["text-summary"],
      thresholds: {
        "packages/core/src/**": { lines: 95 },
        "packages/server/src/**": { lines: 90 },
        "packages/data/src/**": { lines: 90 },
        "packages/bots/src/**": { lines: 90 },
        "packages/client/src/game/**": { lines: 85 },
      },
    },
  },
});
