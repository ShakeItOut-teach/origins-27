const CHARTE = "docs/identite/charte.md";
const CONTROLES = "docs/identite/charte-controles.md";
const LIVRE = "docs/regles/interface.md";
const ANNEXE = /^docs\/identite\/(charte-[^/]+\.md)$/;
const MOTS_AU_PLUS = 6500;
const NOMBRE_DE_REGLES = 60;

const mots = (texte) => (texte.match(/\S*[\p{L}\p{N}]\S*/gu) ?? []).length;
const numeros = Array.from(
  { length: NOMBRE_DE_REGLES },
  (_, rang) => `G-${String(rang + 1).padStart(2, "0")}`,
);

function reglesEcrites(texte, motif) {
  const compte = new Map(numeros.map((numero) => [numero, 0]));
  for (const [, numero] of texte.matchAll(motif)) compte.set(numero, (compte.get(numero) ?? 0) + 1);
  return [...compte].filter(([numero, fois]) => fois !== 1 || !numeros.includes(numero));
}

function ecartsDesNumeros(fichier, texte, motif) {
  return reglesEcrites(texte, motif).map(([numero, fois]) => ({
    fichier,
    message: !numeros.includes(numero)
      ? `${numero} n'est pas une règle de G-01 à G-60 : en ajouter une demande un ADR et ce contrôle`
      : `${numero} y est écrite ${String(fois)} fois : une règle de G-01 à G-60 s'y écrit une fois, et une seule`,
  }));
}

function ecartsDesAnnexes(fichiers, texte) {
  const presentes = new Set(fichiers.flatMap((f) => ANNEXE.exec(f.chemin)?.[1] ?? []));
  const nommees = new Set(texte.match(/(?<![\w-])charte-[\p{L}\p{N}_-]+\.md/gu) ?? []);
  return [
    ...[...nommees]
      .filter((nom) => !presentes.has(nom))
      .map((nom) => ({ fichier: CHARTE, message: `l'annexe ${nom} n'existe pas` })),
    ...[...presentes]
      .filter((nom) => !nommees.has(nom))
      .map((nom) => ({
        fichier: `docs/identite/${nom}`,
        message: "la charte ne nomme pas cette annexe : personne ne saurait qu'il faut la lire",
      })),
  ];
}

function charteRangee(fichiers) {
  const textes = new Map(fichiers.map((f) => [f.chemin, f.texte]));
  if (!textes.has(CHARTE) && !textes.has(LIVRE)) return [];
  const texte = textes.get(CHARTE) ?? "";
  const total = mots(texte);
  const tropLongue = {
    fichier: CHARTE,
    message: `${String(total)} mots, ${String(MOTS_AU_PLUS)} au plus : déplace un détail dans une annexe, sans l'effacer (ADR 0212)`,
  };
  return [
    ...(total > MOTS_AU_PLUS ? [tropLongue] : []),
    ...ecartsDesNumeros(CHARTE, texte, /^\s*- \*\*(G-\d+) — /gm),
    ...ecartsDesNumeros(CONTROLES, textes.get(CONTROLES) ?? "", /^\s*- \*\*(G-\d+)\*\* — /gm),
    ...ecartsDesAnnexes(fichiers, texte),
  ].map((ecart) => ({ regle: "F-14/charte", ...ecart }));
}

module.exports = { MOTS_AU_PLUS, charteRangee, mots };
