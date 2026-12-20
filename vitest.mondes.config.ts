import { defineConfig } from "vitest/config";

// Les dates de la saison rejouées dans plusieurs mondes (ADR 0142) : une saison entière par
// rythme et par monde, trop long pour `pnpm check`. La CI les lance dans un travail à part
// (`pnpm test:mondes`), en même temps que les autres vérifications. Ce fichier fait partie de
// la barrière : le modifier demande un ADR.
export default defineConfig({
  test: {
    env: { TZ: "UTC" },
    include: ["packages/bots/mondes/**/*.test.ts"],
    testTimeout: 60_000,
  },
});
