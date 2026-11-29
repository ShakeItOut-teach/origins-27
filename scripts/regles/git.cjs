// Les questions posées à Git : à quoi compare-t-on, quels fichiers existent, qu'y avait-il avant.
const { execFileSync } = require("node:child_process");

function git(args) {
  return execFileSync("git", args, {
    encoding: "utf8",
    maxBuffer: 256 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
  });
}

/** Comme `git`, mais renvoie `null` au lieu d'échouer. */
function tenter(args) {
  try {
    return git(args);
  } catch {
    return null;
  }
}

function existe(commit) {
  return tenter(["cat-file", "-e", `${commit}^{commit}`]) !== null;
}

/**
 * Le commit auquel on compare le changement : ce qui est déjà sur `main`.
 * En CI, il est donné par `REGLES_BASE`. Ailleurs : le point où la branche a quitté `main` ;
 * et sur `main` même, le commit d'avant.
 */
function base() {
  const voulu = process.env.REGLES_BASE ?? "";
  // Une base demandée et introuvable est une panne : on ne se rabat pas sur autre chose.
  if (voulu !== "" && !/^0+$/.test(voulu)) return existe(voulu) ? voulu : null;
  const tete = tenter(["rev-parse", "HEAD"])?.trim() ?? null;
  const commun = tenter(["merge-base", "HEAD", "origin/main"])?.trim() ?? null;
  if (commun !== null && commun !== tete) return commun;
  const sale = (tenter(["status", "--porcelain"]) ?? "").trim() !== "";
  if (sale) return tete;
  return tenter(["rev-parse", "HEAD^"])?.trim() ?? null;
}

function liste(sortie) {
  return (sortie ?? "").split("\0").filter((ligne) => ligne !== "");
}

/** Tous les fichiers du dépôt : suivis par Git, ou nouveaux et non ignorés. */
function fichiers() {
  const suivis = liste(git(["ls-files", "-z"]));
  const nouveaux = liste(git(["ls-files", "-z", "--others", "--exclude-standard"]));
  return [...new Set([...suivis, ...nouveaux])].sort();
}

/** Le contenu d'un fichier tel qu'il était à `commit`, ou `null` s'il n'existait pas. */
function avant(commit, chemin) {
  if (commit === null) return null;
  return tenter(["show", `${commit}:${chemin}`]);
}

/** Les fichiers qui existaient à `commit` sous `dossier`. */
function fichiersAvant(commit, dossier) {
  if (commit === null) return [];
  return liste(tenter(["ls-tree", "-r", "-z", "--name-only", commit, "--", dossier]));
}

/**
 * Ce qui a changé depuis `commit`, dossier de travail compris :
 * `A` ajouté, `M` modifié, `D` supprimé. Un fichier renommé compte comme supprimé puis ajouté.
 */
function changements(commit) {
  if (commit === null) return [];
  const champs = liste(git(["diff", "--name-status", "--no-renames", "-z", commit]));
  const resultat = [];
  for (let i = 0; i + 1 < champs.length; i += 2) {
    resultat.push({ etat: champs[i].charAt(0), chemin: champs[i + 1] });
  }
  for (const chemin of liste(git(["ls-files", "-z", "--others", "--exclude-standard"]))) {
    resultat.push({ etat: "A", chemin });
  }
  return resultat;
}

/** Un commit en une ligne lisible : son début et son titre. */
function decrire(commit) {
  return tenter(["log", "-1", "--format=%h « %s »", commit])?.trim() ?? commit;
}

module.exports = { git, tenter, base, decrire, fichiers, avant, fichiersAvant, changements };
