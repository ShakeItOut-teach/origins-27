const CHEMIN = /^docs\/adr\/(\d{4})-[^/]+\.md$/;
const DATE_ET_ETAT = /^Date : (\d{4}-\d{2}-\d{2})\s+·\s+État : /m;
const VERBE =
  /(?<!\p{L})(?:(?<active>(?:remplace|change|modifie)(?:nt)?)|(?<passive>(?:remplac|chang|modifi)ée?s?)|(?<neutre>(?:complète|précise|suit)(?:nt)?(?=\s+(?:la\s|les?\s|l'))))(?!\p{L})/giu;
const NIE = /(?<!\p{L})(?:ne|n'(?:est|a|ont|était)|ne sont)\s+(?:\p{L}+\s+)?$/iu;
const SEULEMENT = /^(?:\s+(?:plus|en partie))?\s+que\s/i;
const PAR_CELLE_CI =
  /(?<!\p{L})(?:remplace|change|modifie)(?:nt)? (?:celle|celui|celles|ceux)(?:-ci| d'ici)/iu;
const COMMENCE_PAR_LE_VERBE = /^[\s-]*(?:remplace|change|modifie)(?:nt)?(?!\p{L})/iu;
const EN_ENTIER =
  /(?:^[\s-]*|État : )remplacée? par (?:l'|les )ADR (\d{4}(?:(?:, | et )(?:l'ADR )?\d{4})*)/iu;

const numeroDe = (chemin) => CHEMIN.exec(chemin)?.[1];
const enteteDe = (texte) => texte.split(/^## /m)[0];
const numerosDans = (morceau) => morceau.match(/(?<![\d-])\d{4}(?![\d-])/g) ?? [];

function sansParentheses(texte) {
  let profondeur = 0;
  return [...texte]
    .map((signe) => {
      if (signe === "(") profondeur += 1;
      const dehors = profondeur === 0;
      if (signe === ")") profondeur = Math.max(0, profondeur - 1);
      return dehors ? signe : " ".repeat(signe.length);
    })
    .join("");
}

function phrasesDe(texte) {
  return texte
    .replace(/\*\*/g, "")
    .replace(/^>[ \t]?/gm, "")
    .replace(/:[ \t]*\n\s*\n(?=[-*] )/g, ":\n")
    .split(/\n\s*\n/)
    .flatMap((bloc) =>
      bloc.replace(/\s+/g, " ").split(/(?<=[.!?](?:\s?»)?\)?)\s+(?=[\p{Lu}«*>`-])/u),
    );
}

function sensDuVerbe(verbe, dehors) {
  const { active, passive } = verbe.groups;
  const suite = dehors.slice(verbe.index + verbe[0].length);
  if (NIE.test(dehors.slice(0, verbe.index)) && !SEULEMENT.test(suite)) return "neutre";
  if (active !== undefined) return "active";
  return passive === undefined ? "neutre" : "passive";
}

function liensDe(phrase) {
  const dehors = sansParentheses(phrase);
  if (PAR_CELLE_CI.test(dehors)) return { changees: [], changeePar: numerosDans(dehors) };
  const verbes = [...dehors.matchAll(VERBE)];
  const morceaux = verbes.map((verbe, rang) => ({
    sens: sensDuVerbe(verbe, dehors),
    bornes: [verbe.index, verbes[rang + 1]?.index],
  }));
  const lus = (sens, texte) =>
    morceaux
      .filter((morceau) => morceau.sens === sens)
      .flatMap(({ bornes }) => numerosDans(texte.slice(...bornes)));
  return { changees: lus("active", phrase), changeePar: lus("passive", dehors) };
}

function lireDecision({ chemin, texte }) {
  const numero = numeroDe(chemin);
  const entete = enteteDe(texte).replace(/^# .*$/m, "");
  const phrases = phrasesDe(entete);
  const liens = phrases.map((phrase) => ({ phrase, ...liensDe(phrase) }));
  return {
    chemin,
    numero,
    date: DATE_ET_ETAT.exec(entete)?.[1],
    citees: new Set(numerosDans(entete)),
    changees: liens.flatMap(({ phrase, changees }) =>
      changees.filter((n) => n < numero || (n > numero && COMMENCE_PAR_LE_VERBE.test(phrase))),
    ),
    changeePar: liens.flatMap(({ changeePar }) => changeePar).filter((n) => n > numero),
    remplaceePar: phrases.flatMap((phrase) => numerosDans(EN_ENTIER.exec(phrase)?.[1] ?? "")),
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
      .map((numero) => parNumero.get(numero))
      .filter((autre) => autre !== undefined && !autre.citees.has(d.numero))
      .map((autre) => ({
        regle: "C-15",
        fichier: autre.chemin,
        message: `l'ADR ${d.numero} change cette décision : écris-le dans son en-tête (« Remplacé en partie par l'ADR ${d.numero} (date) : … »)`,
      })),
  );
  return [...sansEtat, ...sansRenvoi];
}

module.exports = { lireDecisions, renvoisManquants };
