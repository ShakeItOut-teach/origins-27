const { spawnSync } = require("node:child_process");
const path = require("node:path");
const git = require("./git.cjs");
const { modeDe } = require("./mode.cjs");

const RACINE = path.resolve(__dirname, "..", "..");
const COMMITLINT = "node_modules/@commitlint/cli/cli.js";

function etapes(mode, base) {
  if (mode !== "atelier") return [["pnpm", "check"]];
  return [
    ["node", "scripts/regles/index.cjs"],
    ["node", COMMITLINT, "--from", base, "--to", "HEAD"],
  ];
}

const enchainer = (commandes, lancer) =>
  commandes.every((commande) => lancer(commande) === 0) ? 0 : 1;

function lancer([outil, ...args]) {
  const aNode = outil === "node";
  return spawnSync(aNode ? process.execPath : outil, args, { stdio: "inherit", shell: !aNode })
    .status;
}

function principal() {
  process.chdir(RACINE);
  const base = git.base();
  if (base === null) {
    console.error("Impossible de trouver à quoi comparer ce changement.");
    process.exit(1);
  }
  const mode = modeDe("HEAD");
  const code = enchainer(etapes(mode, base), lancer);
  if (code === 0 && mode === "atelier") {
    console.log("Mode atelier : règles et commits en ordre. La CI joue le reste.");
  }
  process.exit(code);
}

if (require.main === module) principal();

module.exports = { enchainer, etapes };
