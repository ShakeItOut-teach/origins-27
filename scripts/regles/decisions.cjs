const fs = require("node:fs");
const path = require("node:path");
const { lireDecisions } = require("./controles/decisions.cjs");

const DOSSIER = "docs/adr";

const simplifier = (texte) =>
  texte
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replaceAll("œ", "oe")
    .replaceAll("’", "'");

function lire(fichiers) {
  const textes = new Map(fichiers.map((f) => [f.chemin, f.texte]));
  const lues = lireDecisions(fichiers);
  const connus = new Set(lues.map((d) => d.numero));
  return lues.map((d) => {
    const texte = textes.get(d.chemin);
    const annoncees = lues.filter((autre) => autre.changees.includes(d.numero));
    const suites = new Set([...annoncees.map((autre) => autre.numero), ...d.changeePar]);
    const remplaceePar = d.remplaceePar.filter((n) => connus.has(n)).sort();
    return {
      ...d,
      titre: /^# (?:ADR \d{4} — )?(.*)$/m.exec(texte)?.[1] ?? d.chemin,
      remplaceePar,
      changeePar: [...suites].filter((n) => connus.has(n) && !remplaceePar.includes(n)).sort(),
      texte,
    };
  });
}

function ligne({ numero, date, titre, remplaceePar, changeePar }) {
  const marques = [
    ["REMPLACÉE", remplaceePar],
    ["changée", changeePar],
  ]
    .filter(([, numeros]) => numeros.length > 0)
    .map(([mot, numeros]) => `${mot} par ${numeros.join(", ")}`);
  const debut = `${numero}  ${date}  ${titre}`;
  return marques.length === 0 ? debut : `${debut}  [${marques.join(" ; ")}]`;
}

function chercher(decisions, mots) {
  const voulus = mots.map(
    (mot) =>
      new RegExp(
        `(?<![\\p{L}\\p{N}])${simplifier(mot).replace(/[\\^$.*+?()[\]{}|]/g, "\\$&")}`,
        "u",
      ),
  );
  const contient = (texte) => {
    const simple = simplifier(texte);
    return voulus.every((motif) => motif.test(simple));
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
