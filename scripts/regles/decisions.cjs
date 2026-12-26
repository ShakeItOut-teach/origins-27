const fs = require("node:fs");
const path = require("node:path");
const { REMPLACEE, lireDecisions, numerosDans } = require("./controles/decisions.cjs");

const DOSSIER = "docs/adr";

const simplifier = (texte) =>
  texte
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

function lire(fichiers) {
  const textes = new Map(fichiers.map((f) => [f.chemin, f.texte]));
  const lues = lireDecisions(fichiers);
  return lues.map((d) => {
    const texte = textes.get(d.chemin);
    const suites = new Set([
      ...lues.filter((autre) => autre.changees.includes(d.numero)).map((autre) => autre.numero),
      ...d.phrases.filter((p) => REMPLACEE.test(p)).flatMap(numerosDans),
    ]);
    return {
      ...d,
      titre: /^# (?:ADR \d{4} — )?(.*)$/m.exec(texte)?.[1] ?? d.chemin,
      suites: [...suites].filter((n) => n > d.numero && lues.some((a) => a.numero === n)).sort(),
      entiere: d.phrases.some((p) => /^Remplacée? par l'ADR \d{4}/.test(p)),
      texte,
    };
  });
}

function ligne({ numero, date, titre, suites, entiere }) {
  const debut = `${numero}  ${date}  ${titre}`;
  if (suites.length === 0) return debut;
  return `${debut}  [${entiere ? "REMPLACÉE" : "changée"} par ${suites.join(", ")}]`;
}

function chercher(decisions, mots) {
  const voulus = mots.map(simplifier);
  const contient = (texte) => {
    const simple = simplifier(texte);
    return voulus.every((mot) => simple.includes(mot));
  };
  const titres = decisions.filter((d) => contient(d.titre));
  const textes = decisions.filter((d) => !titres.includes(d) && contient(d.texte));
  return { titres, textes };
}

function principal() {
  const racine = path.resolve(__dirname, "..", "..");
  const fichiers = fs
    .readdirSync(path.join(racine, DOSSIER))
    .sort()
    .map((nom) => ({
      chemin: `${DOSSIER}/${nom}`,
      texte: fs.readFileSync(path.join(racine, DOSSIER, nom), "utf8"),
    }));
  const decisions = lire(fichiers);
  const mots = process.argv.slice(2);
  if (mots.length === 0) {
    console.log(decisions.map(ligne).join("\n"));
    return;
  }
  const { titres, textes } = chercher(decisions, mots);
  console.log(`Dans le titre (${String(titres.length)}) :`);
  console.log(titres.map(ligne).join("\n"));
  console.log(`\nDans le texte seulement (${String(textes.length)}) :`);
  console.log(textes.map(ligne).join("\n"));
}

if (require.main === module) principal();

module.exports = { chercher, lire, ligne };
