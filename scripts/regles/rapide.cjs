const { spawn } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const git = require("./git.cjs");

process.chdir(path.resolve(__dirname, "..", ".."));

const PAQUETS_RAPIDES = ["core", "data", "server", "client"].map((nom) => `packages/${nom}/src`);
const CODE = /\.(?:ts|tsx|js|cjs|mjs)$/;
const PAR_LOT = 150;

const OUTILS = {
  prettier: "node_modules/prettier/bin/prettier.cjs",
  eslint: "node_modules/eslint/bin/eslint.js",
  tsc: "node_modules/typescript/bin/tsc",
  vitest: "node_modules/vitest/vitest.mjs",
};

function lancer(nom, outil, args) {
  const debut = Date.now();
  return new Promise((finir) => {
    const enfant = spawn(process.execPath, [outil, ...args]);
    let sortie = "";
    const garder = (morceau) => {
      sortie += String(morceau);
    };
    enfant.stdout.on("data", garder);
    enfant.stderr.on("data", garder);
    enfant.on("close", (code) => {
      const duree = ((Date.now() - debut) / 1000).toFixed(0);
      console.log(`${code === 0 ? "✓" : "✗"} ${nom} (${duree} s)`);
      if (code !== 0) console.error(sortie);
      finir(code === 0);
    });
  });
}

function baseProche() {
  const distance = (base) => Number(git.git(["rev-list", "--count", `${base}..HEAD`]));
  const bases = ["origin/main", "origin/prochaine-version"]
    .map((branche) => git.tenter(["merge-base", "HEAD", branche])?.trim())
    .filter((base) => base !== undefined)
    .sort((a, b) => distance(a) - distance(b));
  return bases[0] ?? null;
}

function parLots(fichiers) {
  const lots = [];
  for (let i = 0; i < fichiers.length; i += PAR_LOT) lots.push(fichiers.slice(i, i + PAR_LOT));
  return lots;
}

const enLots = (nom, outil, args, fichiers) =>
  parLots(fichiers).map((lot) => () => lancer(nom, outil, [...args, ...lot]));

function verificationsFixes(fichiers) {
  const lint = ["--max-warnings", "0", "--no-warn-ignored", "--pass-on-unpruned-suppressions"];
  const code = fichiers.filter((nom) => CODE.test(nom));
  return [
    ...enLots("format", OUTILS.prettier, ["--check", "--ignore-unknown"], fichiers),
    ...enLots("lint", OUTILS.eslint, lint, code),
    () => lancer("types", OUTILS.tsc, ["--noEmit", "-p", "tsconfig.json"]),
    () => lancer("types du client", OUTILS.tsc, ["--noEmit", "-p", "packages/client"]),
    () => lancer("règles", "scripts/regles/index.cjs", []),
  ];
}

function testsLies(base, fichiers) {
  const dansLesRobots = fichiers.some((nom) => nom.startsWith("packages/bots/"));
  const dossiers = dansLesRobots ? [...PAQUETS_RAPIDES, "packages/bots/src"] : PAQUETS_RAPIDES;
  const reglages = ["run", "--changed", base, "--passWithNoTests", "--reporter=dot"];
  const jeu = () => lancer("tests liés", OUTILS.vitest, [...reglages, ...dossiers]);
  const essais = fs
    .readdirSync("scripts/regles")
    .filter((nom) => nom.endsWith(".test.cjs"))
    .map((nom) => `scripts/regles/${nom}`);
  const barriere = () => lancer("essais de la barrière", "--test", essais);
  return fichiers.some((nom) => nom.startsWith("scripts/regles/")) ? [jeu, barriere] : [jeu];
}

async function principal() {
  const debut = Date.now();
  const base = baseProche();
  if (base === null) {
    console.error("Impossible de trouver la base de la branche : `git fetch origin`.");
    process.exit(1);
  }
  const fichiers = git
    .changements(base)
    .filter((c) => c.etat !== "D")
    .map((c) => c.chemin);
  console.log(`${String(fichiers.length)} fichiers changés depuis ${git.decrire(base)}`);
  const fixes = await Promise.all(verificationsFixes(fichiers).map((faire) => faire()));
  const tests = await Promise.all(testsLies(base, fichiers).map((faire) => faire()));
  const duree = ((Date.now() - debut) / 1000).toFixed(0);
  const juste = [...fixes, ...tests].every(Boolean);
  console.log(`${juste ? "Rapide : bon" : "Rapide : à corriger"}, en ${duree} s.`);
  console.log("Les saisons des robots et tous les autres tests tournent dans la CI, sur le lot.");
  if (!juste) process.exit(1);
}

void principal();
