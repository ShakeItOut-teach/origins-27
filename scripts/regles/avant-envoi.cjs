const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const git = require("./git.cjs");
const controles = require("./controles/depot.cjs");
const { migrations } = require("./controles/base.cjs");
const { modeDe } = require("./mode.cjs");

process.chdir(path.resolve(__dirname, "..", ".."));

function ecartsBonMarche(base) {
  const changements = git.changements(base);
  const fichiers = changements
    .filter((c) => c.etat !== "D" && !controles.BINAIRE.test(c.chemin))
    .filter((c) => fs.existsSync(c.chemin))
    .map(({ chemin }) => ({ chemin, texte: fs.readFileSync(chemin, "utf8") }));
  return [
    ...controles.secrets(fichiers),
    ...migrations(git.fichiersAvant(base, "supabase/migrations"), changements),
  ];
}

function formatDesCommits(base) {
  const outil = path.join("node_modules", "@commitlint", "cli", "cli.js");
  return spawnSync(process.execPath, [outil, "--from", base, "--to", "HEAD"], {
    stdio: "inherit",
  }).status;
}

function principal() {
  if (modeDe("HEAD") !== "atelier") {
    process.exit(spawnSync("pnpm", ["check"], { stdio: "inherit", shell: true }).status ?? 1);
  }
  const base = git.base();
  if (base === null) {
    console.error("Impossible de trouver à quoi comparer ce changement.");
    process.exit(1);
  }
  const ecarts = ecartsBonMarche(base);
  for (const { regle, fichier, message } of ecarts) {
    console.error(`  ✗ ${regle} ${fichier} : ${message}`);
  }
  if (ecarts.length > 0 || formatDesCommits(base) !== 0) process.exit(1);
  console.log("Mode atelier : secrets, migrations et commits en ordre. La CI joue le reste.");
}

principal();
