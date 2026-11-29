// Mesurer un fichier TypeScript : ses lignes de code, ses fonctions, ses textes écrits en dur.
// On lit l'arbre du programme avec le compilateur TypeScript : aucune approximation par texte.
const ts = require("typescript");

function lire(chemin, texte) {
  const genre = chemin.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  return ts.createSourceFile(chemin, texte, ts.ScriptTarget.Latest, true, genre);
}

function estCommentaireDeDoc(noeud) {
  return noeud.kind >= ts.SyntaxKind.FirstJSDocNode && noeud.kind <= ts.SyntaxKind.LastJSDocNode;
}

/** Les numéros des lignes qui portent du code : ni vides, ni faites seulement de commentaires. */
function lignesDeCode(source) {
  const lignes = new Set();
  const ligneDe = (position) => source.getLineAndCharacterOfPosition(position).line;
  const visiter = (noeud) => {
    if (estCommentaireDeDoc(noeud)) return;
    const enfants = noeud.getChildren(source);
    if (enfants.length > 0) {
      enfants.forEach(visiter);
      return;
    }
    if (noeud.kind === ts.SyntaxKind.EndOfFileToken) return;
    if (noeud.kind === ts.SyntaxKind.JsxText && noeud.containsOnlyTriviaWhiteSpaces) return;
    const fin = ligneDe(noeud.getEnd());
    for (let ligne = ligneDe(noeud.getStart(source)); ligne <= fin; ligne += 1) lignes.add(ligne);
  };
  visiter(source);
  return lignes;
}

function estFonction(noeud) {
  return (
    ts.isFunctionDeclaration(noeud) ||
    ts.isFunctionExpression(noeud) ||
    ts.isArrowFunction(noeud) ||
    ts.isMethodDeclaration(noeud) ||
    ts.isConstructorDeclaration(noeud) ||
    ts.isGetAccessorDeclaration(noeud) ||
    ts.isSetAccessorDeclaration(noeud)
  );
}

/** Le nom d'une fonction, pris sur elle ou sur ce qui la reçoit (`const nom = () => …`). */
function nomDe(noeud) {
  if (noeud.name !== undefined && ts.isIdentifier(noeud.name)) return noeud.name.text;
  if (ts.isConstructorDeclaration(noeud)) return "constructor";
  const parent = noeud.parent;
  const porteNom =
    ts.isVariableDeclaration(parent) ||
    ts.isPropertyAssignment(parent) ||
    ts.isPropertyDeclaration(parent);
  if (porteNom && ts.isIdentifier(parent.name)) return parent.name.text;
  return "(sans nom)";
}

const BRANCHES = new Set([
  ts.SyntaxKind.IfStatement,
  ts.SyntaxKind.ConditionalExpression,
  ts.SyntaxKind.ForStatement,
  ts.SyntaxKind.ForInStatement,
  ts.SyntaxKind.ForOfStatement,
  ts.SyntaxKind.WhileStatement,
  ts.SyntaxKind.DoStatement,
  ts.SyntaxKind.CaseClause,
  ts.SyntaxKind.CatchClause,
]);

const OPERATEURS_DE_CHOIX = new Set([
  ts.SyntaxKind.AmpersandAmpersandToken,
  ts.SyntaxKind.BarBarToken,
  ts.SyntaxKind.QuestionQuestionToken,
  ts.SyntaxKind.AmpersandAmpersandEqualsToken,
  ts.SyntaxKind.BarBarEqualsToken,
  ts.SyntaxKind.QuestionQuestionEqualsToken,
]);

const BLOCS = new Set([
  ts.SyntaxKind.IfStatement,
  ts.SyntaxKind.ForStatement,
  ts.SyntaxKind.ForInStatement,
  ts.SyntaxKind.ForOfStatement,
  ts.SyntaxKind.WhileStatement,
  ts.SyntaxKind.DoStatement,
  ts.SyntaxKind.SwitchStatement,
  ts.SyntaxKind.TryStatement,
]);

function compteCommeChemin(noeud) {
  if (BRANCHES.has(noeud.kind)) return true;
  return ts.isBinaryExpression(noeud) && OPERATEURS_DE_CHOIX.has(noeud.operatorToken.kind);
}

/** Un `else if` continue le `if` d'avant : il ne s'enfonce pas d'un niveau de plus. */
function estSuiteDeSinon(noeud) {
  return (
    ts.isIfStatement(noeud) &&
    ts.isIfStatement(noeud.parent) &&
    noeud.parent.elseStatement === noeud
  );
}

/**
 * Le nombre de chemins d'une fonction (1 + chaque choix) et sa profondeur d'imbrication.
 * Les fonctions qu'elle contient sont mesurées à part : on n'y entre pas.
 */
function cheminsEtProfondeur(fonction) {
  let chemins = 1;
  let profondeurMax = 0;
  const visiter = (noeud, profondeur) => {
    if (estFonction(noeud)) return;
    if (compteCommeChemin(noeud)) chemins += 1;
    const dessous = BLOCS.has(noeud.kind) && !estSuiteDeSinon(noeud) ? profondeur + 1 : profondeur;
    profondeurMax = Math.max(profondeurMax, dessous);
    ts.forEachChild(noeud, (enfant) => {
      visiter(enfant, dessous);
    });
  };
  ts.forEachChild(fonction, (enfant) => {
    visiter(enfant, 0);
  });
  return { chemins, profondeur: profondeurMax };
}

/** Toutes les fonctions d'un fichier, chacune avec ses mesures. */
function fonctions(source, lignes) {
  const resultat = [];
  const ligneDe = (position) => source.getLineAndCharacterOfPosition(position).line;
  const visiter = (noeud) => {
    if (estFonction(noeud) && noeud.body !== undefined) {
      const debut = ligneDe(noeud.getStart(source));
      const fin = ligneDe(noeud.getEnd());
      let taille = 0;
      for (let ligne = debut; ligne <= fin; ligne += 1) if (lignes.has(ligne)) taille += 1;
      resultat.push({
        nom: nomDe(noeud),
        ligne: debut + 1,
        lignes: taille,
        parametres: noeud.parameters.length,
        ...cheminsEtProfondeur(noeud),
      });
    }
    ts.forEachChild(noeud, visiter);
  };
  visiter(source);
  return resultat;
}

const AVEC_LETTRE = /\p{L}/u;
/** Les attributs dont la valeur est lue ou vue par le joueur. */
const ATTRIBUTS_LUS = new Set(["aria-label", "title", "alt", "placeholder", "aria-description"]);

function estTexteLitteral(noeud) {
  return ts.isStringLiteral(noeud) || ts.isNoSubstitutionTemplateLiteral(noeud);
}

/** Les textes écrits en dur dans l'écran : entre deux balises, ou dans un attribut lu. */
function textesEnDur(source) {
  const resultat = [];
  const noter = (noeud, texte) => {
    if (!AVEC_LETTRE.test(texte)) return;
    const ligne = source.getLineAndCharacterOfPosition(noeud.getStart(source)).line + 1;
    resultat.push({ ligne, texte: texte.trim().replace(/\s+/g, " ").slice(0, 40) });
  };
  const visiter = (noeud) => {
    if (ts.isJsxText(noeud)) {
      noter(noeud, noeud.text);
    } else if (ts.isJsxExpression(noeud) && noeud.expression !== undefined) {
      const dansUneBalise = ts.isJsxElement(noeud.parent) || ts.isJsxFragment(noeud.parent);
      if (dansUneBalise && estTexteLitteral(noeud.expression)) {
        noter(noeud, noeud.expression.text);
      }
    } else if (ts.isJsxAttribute(noeud) && ATTRIBUTS_LUS.has(noeud.name.getText(source))) {
      const valeur = noeud.initializer;
      if (valeur !== undefined && ts.isStringLiteral(valeur)) noter(noeud, valeur.text);
      const dedans =
        valeur !== undefined && ts.isJsxExpression(valeur) ? valeur.expression : undefined;
      if (dedans !== undefined && estTexteLitteral(dedans)) noter(noeud, dedans.text);
    }
    ts.forEachChild(noeud, visiter);
  };
  visiter(source);
  return resultat;
}

/** Tout ce qu'on mesure d'un fichier TypeScript, en une fois. */
function mesurer(chemin, texte) {
  const source = lire(chemin, texte);
  const lignes = lignesDeCode(source);
  return {
    lignes: lignes.size,
    fonctions: fonctions(source, lignes),
    textes: chemin.endsWith(".tsx") ? textesEnDur(source) : [],
  };
}

module.exports = { mesurer };
