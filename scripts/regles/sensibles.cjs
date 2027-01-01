const { FICHIER_DU_MODE } = require("./mode.cjs");

const JEU = "packages/client/src/game/";

const SENSIBLES = {
  serveur: ["packages/server/", "scripts/bundle-server.cjs", "scripts/try-function.cjs"],
  base: ["supabase/"],
  sauvegardes: [
    "packages/core/src/save",
    "packages/core/src/player.ts",
    "packages/core/src/types/state.ts",
    `${JEU}store.ts`,
    `${JEU}kept`,
    `${JEU}orphanGame`,
    `${JEU}previousGame`,
    `${JEU}shelf.ts`,
  ],
  connexion: [
    `${JEU}api.ts`,
    `${JEU}config.ts`,
    `${JEU}session`,
    `${JEU}accountLinks`,
    `${JEU}link.ts`,
    `${JEU}linkAddress`,
    `${JEU}newAddress`,
    `${JEU}passage`,
    `${JEU}usePassage`,
    `${JEU}community.ts`,
    `${JEU}retry.ts`,
    "packages/client/src/main.tsx",
    "packages/client/src/addressBoot.ts",
    "packages/client/src/passageBoot",
    "packages/client/src/passageRoom",
  ],
  "mise à jour du site": ["packages/client/public/sw.js"],
  barrière: [
    ".github/",
    "scripts/regles/",
    "scripts/mise-en-ligne/",
    "scripts/parties/",
    "lefthook.yml",
    FICHIER_DU_MODE,
    "package.json",
    "pnpm-lock.yaml",
    "pnpm-workspace.yaml",
    "vitest.config.ts",
    "vitest.mondes.config.ts",
    "eslint.config.js",
  ],
};

const DEBUTS = Object.values(SENSIBLES)
  .flat()
  .map((debut) => debut.toLowerCase());

function estSensible(nom) {
  const bas = nom.toLowerCase();
  return DEBUTS.some((debut) => bas.startsWith(debut));
}

const sensiblesParmi = (noms) => noms.filter(estSensible);

module.exports = { SENSIBLES, estSensible, sensiblesParmi };
