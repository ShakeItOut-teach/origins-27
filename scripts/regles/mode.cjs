const { spawnSync } = require("node:child_process");

const FICHIER_DU_MODE = "docs/regles/mode.json";

function lireMode(texte) {
  try {
    return JSON.parse(texte)?.mode === "atelier" ? "atelier" : "lance";
  } catch {
    return "lance";
  }
}

function modeDe(commit) {
  const lu = spawnSync("git", ["show", `${commit}:${FICHIER_DU_MODE}`], { encoding: "utf8" });
  return lu.status === 0 ? lireMode(lu.stdout) : "lance";
}

module.exports = { FICHIER_DU_MODE, lireMode, modeDe };
