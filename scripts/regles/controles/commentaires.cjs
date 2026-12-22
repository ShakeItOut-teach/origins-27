const ts = require("typescript");

const REGLE = "C-04/commentaire";
const CODE = /^(packages|scripts|supabase)\/.+\.(ts|tsx|mts|cts|js|jsx|cjs|mjs|css|sql)$/;
const CONSIGNES = [/^\/\/\/\s*<reference\s+(types|path|lib)="[^"\n]+"\s*\/>\s*$/];
const LANGAGES = [
  [/\.tsx$/, ts.ScriptKind.TSX],
  [/\.jsx$/, ts.ScriptKind.JSX],
  [/\.[cm]?ts$/, ts.ScriptKind.TS],
];
const DOLLARS = /^\$(?:[A-Za-z_][A-Za-z0-9_]*)?\$/;
const LETTRE_DE_NOM = /[A-Za-z0-9_$]/;

const estConsigne = (texte) => CONSIGNES.some((motif) => motif.test(texte));

const estDoc = (noeud) =>
  noeud.kind >= ts.SyntaxKind.FirstJSDocNode && noeud.kind <= ts.SyntaxKind.LastJSDocNode;

function rangesTs(chemin, texte) {
  const langage = LANGAGES.find(([motif]) => motif.test(chemin))?.[1] ?? ts.ScriptKind.JS;
  const source = ts.createSourceFile(chemin, texte, ts.ScriptTarget.Latest, true, langage);
  const trouves = new Map();
  const noter = (position) => {
    const autour = [
      ...(ts.getTrailingCommentRanges(texte, position) ?? []),
      ...(ts.getLeadingCommentRanges(texte, position) ?? []),
    ];
    autour.forEach((r) => trouves.set(r.pos, { debut: r.pos, fin: r.end }));
  };
  const visiter = (noeud) => {
    if (estDoc(noeud)) return;
    const enfants = noeud.getChildren(source);
    if (enfants.length > 0) enfants.forEach(visiter);
    else if (noeud.kind !== ts.SyntaxKind.JsxText) noter(noeud.pos);
  };
  visiter(source);
  return [...trouves.values()];
}

function finDeChaineCss(texte, debut) {
  const guillemet = texte[debut];
  let i = debut + 1;
  while (i < texte.length && texte[i] !== guillemet && texte[i] !== "\n") {
    i += texte[i] === "\\" ? 2 : 1;
  }
  return i + 1;
}

function rangesCss(texte) {
  const trouves = [];
  let i = 0;
  while (i < texte.length) {
    if (texte[i] === '"' || texte[i] === "'") {
      i = finDeChaineCss(texte, i);
    } else if (texte.startsWith("/*", i)) {
      const fin = texte.indexOf("*/", i + 2);
      const bout = fin === -1 ? texte.length : fin + 2;
      trouves.push({ debut: i, fin: bout });
      i = bout;
    } else {
      i += 1;
    }
  }
  return trouves;
}

function finDeBlocSql(texte, debut, limite) {
  let profondeur = 0;
  let i = debut;
  while (i < limite) {
    if (texte.startsWith("/*", i)) {
      profondeur += 1;
      i += 2;
    } else if (texte.startsWith("*/", i)) {
      profondeur -= 1;
      i += 2;
      if (profondeur === 0) return i;
    } else {
      i += 1;
    }
  }
  return limite;
}

function finDeCitationSql(texte, debut, limite) {
  const guillemet = texte[debut];
  const echappe = guillemet === "'" && /[eE]/.test(texte[debut - 1] ?? "");
  let i = debut + 1;
  while (i < limite) {
    if (echappe && texte[i] === "\\") i += 2;
    else if (texte[i] !== guillemet) i += 1;
    else if (texte[i + 1] === guillemet) i += 2;
    else return i + 1;
  }
  return limite;
}

function balise(texte, i) {
  if (texte[i] !== "$" || LETTRE_DE_NOM.test(texte[i - 1] ?? "")) return null;
  return DOLLARS.exec(texte.slice(i, i + 80))?.[0] ?? null;
}

function rangesSql(texte, debut = 0, limite = texte.length) {
  const trouves = [];
  let i = debut;
  while (i < limite) {
    const corps = balise(texte, i);
    if (texte.startsWith("--", i)) {
      const fin = texte.indexOf("\n", i);
      const bout = fin === -1 || fin > limite ? limite : fin;
      trouves.push({ debut: i, fin: bout });
      i = bout;
    } else if (texte.startsWith("/*", i)) {
      const bout = finDeBlocSql(texte, i, limite);
      trouves.push({ debut: i, fin: bout });
      i = bout;
    } else if (texte[i] === "'" || texte[i] === '"') {
      i = finDeCitationSql(texte, i, limite);
    } else if (corps !== null) {
      const ferme = texte.indexOf(corps, i + corps.length);
      const bout = ferme === -1 || ferme > limite ? limite : ferme;
      trouves.push(...rangesSql(texte, i + corps.length, bout));
      i = Math.min(limite, bout + corps.length);
    } else {
      i += 1;
    }
  }
  return trouves;
}

function rangesDe(chemin, texte) {
  if (chemin.endsWith(".css")) return rangesCss(texte);
  if (chemin.endsWith(".sql")) return rangesSql(texte);
  return rangesTs(chemin, texte);
}

function lignesCommentees(chemin, texte) {
  const debuts = [0];
  for (let i = 0; i < texte.length; i += 1) if (texte[i] === "\n") debuts.push(i + 1);
  const ligneDe = (position) => {
    let bas = 0;
    let haut = debuts.length - 1;
    while (bas < haut) {
      const milieu = Math.ceil((bas + haut) / 2);
      if (debuts[milieu] <= position) bas = milieu;
      else haut = milieu - 1;
    }
    return bas + 1;
  };
  const lignes = new Set();
  for (const { debut, fin } of rangesDe(chemin, texte)) {
    if (estConsigne(texte.slice(debut, fin))) continue;
    for (let n = ligneDe(debut); n <= ligneDe(Math.max(debut, fin - 1)); n += 1) lignes.add(n);
  }
  return [...lignes].sort((a, b) => a - b);
}

function decrire(lignes) {
  const montrees = lignes.slice(0, 8).map(String).join(", ");
  const suite = lignes.length > 8 ? "…" : "";
  return `${String(lignes.length)} lignes de commentaire (lignes ${montrees}${suite}) : le code ne porte aucun commentaire, le pourquoi va dans un ADR ou une spécification`;
}

function commentaires(fichiers) {
  return fichiers
    .filter((f) => CODE.test(f.chemin))
    .flatMap(({ chemin, texte }) => {
      const lignes = lignesCommentees(chemin, texte);
      if (lignes.length === 0) return [];
      const ecart = { regle: REGLE, fichier: chemin, ligne: lignes[0], poids: lignes.length };
      return [{ ...ecart, message: decrire(lignes) }];
    });
}

module.exports = { commentaires, lignesCommentees };
