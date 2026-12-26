const CHEMIN = /^docs\/adr\/(\d{4})-[^/]+\.md$/;
const DATE_ET_ETAT = /^Date : (\d{4}-\d{2}-\d{2})\s+·\s+État : /m;
const CHANGE =
  /(?<![\p{L}])(?:remplace|change|modifie)(?:nt)?(?![\p{L}])(?!\s+(?:pas|rien|jamais)\b)/iu;
const REMPLACEE = /(?<![\p{L}])(?:remplac|chang|modifi)ée?s?(?![\p{L}])/iu;

const numeroDe = (chemin) => CHEMIN.exec(chemin)?.[1];
const enteteDe = (texte) => texte.split(/^## /m)[0];
const numerosDans = (phrase) => phrase.match(/(?<!\d)\d{4}(?![\d-])/g) ?? [];

function phrasesDe(texte) {
  return texte
    .split(/\n\s*\n/)
    .flatMap((bloc) => bloc.replace(/\s+/g, " ").split(/(?<=[.!?])\s+(?=[\p{Lu}«*>-])/u));
}

function lireDecision({ chemin, texte }) {
  const entete = enteteDe(texte).replace(/^# .*$/m, "");
  const phrases = phrasesDe(entete);
  return {
    chemin,
    numero: numeroDe(chemin),
    date: DATE_ET_ETAT.exec(entete)?.[1],
    citees: new Set(numerosDans(entete)),
    changees: phrases.filter((p) => CHANGE.test(p)).flatMap(numerosDans),
    phrases,
  };
}

function lireDecisions(fichiers) {
  return fichiers.filter((f) => CHEMIN.test(f.chemin)).map(lireDecision);
}

function renvoisManquants(fichiers) {
  const decisions = lireDecisions(fichiers);
  const parNumero = new Map(decisions.map((d) => [d.numero, d]));
  const sansEtat = decisions
    .filter((d) => d.date === undefined)
    .map((d) => ({
      regle: "C-15",
      fichier: d.chemin,
      message: "l'en-tête doit porter « Date : AAAA-MM-JJ · État : … »",
    }));
  const sansRenvoi = decisions.flatMap((d) =>
    [...new Set(d.changees)]
      .filter((numero) => numero < d.numero && parNumero.has(numero))
      .map((numero) => parNumero.get(numero))
      .filter((ancienne) => !ancienne.citees.has(d.numero))
      .map((ancienne) => ({
        regle: "C-15",
        fichier: ancienne.chemin,
        message: `l'ADR ${d.numero} change cette décision : écris-le dans son en-tête (« Remplacé en partie par l'ADR ${d.numero} (date) : … »)`,
      })),
  );
  return [...sansEtat, ...sansRenvoi];
}

module.exports = { REMPLACEE, lireDecisions, numerosDans, renvoisManquants };
