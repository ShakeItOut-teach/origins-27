const { sensiblesParmi } = require("./sensibles.cjs");

const PROFONDEUR = 500;

function derniersVerdicts(commit, { git, estUnVerdict, titre, profondeur }) {
  const trouves = [];
  for (;;) {
    const exclus = trouves.map((verdict) => `^${verdict}`);
    const borne = `--max-count=${profondeur + 1}`;
    const sortie = git(["log", "--topo-order", borne, "--format=%H %s", commit, ...exclus]);
    const lignes = sortie.split("\n").filter((ligne) => ligne !== "");
    const suivant = lignes
      .filter((ligne) => ligne.slice(ligne.indexOf(" ") + 1) === titre)
      .map((ligne) => ligne.slice(0, ligne.indexOf(" ")))
      .find(estUnVerdict);
    if (suivant === undefined) return lignes.length > profondeur ? [] : trouves;
    trouves.push(suivant);
  }
}

function examiner(commit, outils) {
  const { git, nomsDes } = outils;
  const verdicts = derniersVerdicts(commit, { profondeur: PROFONDEUR, ...outils });
  const sensibles = (de, a) => sensiblesParmi(nomsDes(de, a));
  const rienDePerdu = (garde, autre) =>
    sensibles(git(["merge-base", garde, autre]), autre).length === 0;
  const changes = verdicts.map((verdict) => ({ verdict, fichiers: sensibles(verdict, commit) }));
  const couvert = changes.some(
    ({ verdict, fichiers }) =>
      fichiers.length === 0 &&
      verdicts.every((autre) => autre === verdict || rienDePerdu(verdict, autre)),
  );
  if (couvert) return { libre: true, fichiers: [], verdicts };
  const fichiers = [...new Set(changes.flatMap((change) => change.fichiers))].sort();
  return { libre: false, fichiers, verdicts };
}

function expliquer({ libre, fichiers, verdicts }) {
  if (libre) {
    return ["Sensible : non. Aucun fichier sensible n'a changé depuis la dernière relecture."];
  }
  if (verdicts.length === 0) {
    return [
      "Sensible : oui. Aucune relecture récente n'est connue : on ne sait pas ce qui change.",
    ];
  }
  return [
    `Sensible : oui. À relire une fois (git diff ${verdicts[0].slice(0, 9)} HEAD -- <fichier>) :`,
    ...fichiers.map((nom) => `  ${nom}`),
  ];
}

module.exports = { examiner, expliquer };
