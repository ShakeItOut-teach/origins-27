// Mesurer un fichier de code : ses lignes, ses fonctions, ses textes écrits en dur.
// On lit l'arbre du programme avec le compilateur TypeScript : aucune approximation par texte.
const ts = require("typescript");

const GENRES = [
  [/\.tsx$/, ts.ScriptKind.TSX],
  [/\.jsx$/, ts.ScriptKind.JSX],
  [/\.[cm]?ts$/, ts.ScriptKind.TS],
];

function lire(chemin, texte) {
  const genre = GENRES.find(([motif]) => motif.test(chemin))?.[1] ?? ts.ScriptKind.JS;
  return ts.createSourceFile(chemin, texte, ts.ScriptTarget.Latest, true, genre);
}

function estCommentaireDeDoc(noeud) {
  return noeud.kind >= ts.SyntaxKind.FirstJSDocNode && noeud.kind <= ts.SyntaxKind.LastJSDocNode;
}

function commentairesAvant(source, position, trouves) {
  const autour = [
    ...(ts.getTrailingCommentRanges(source.text, position) ?? []),
    ...(ts.getLeadingCommentRanges(source.text, position) ?? []),
  ];
  for (const r of autour) trouves.set(r.pos, { start: r.pos, end: r.end });
}

function lignesDeCode(source, commentaires) {
  const lignes = new Set();
  const ligneDe = (position) => source.getLineAndCharacterOfPosition(position).line;
  const visiter = (noeud) => {
    if (estCommentaireDeDoc(noeud)) return;
    const enfants = noeud.getChildren(source);
    if (enfants.length > 0) {
      enfants.forEach(visiter);
      return;
    }
    if (noeud.kind !== ts.SyntaxKind.JsxText) commentairesAvant(source, noeud.pos, commentaires);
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

function nomPorte(noeud) {
  const porteNom =
    ts.isVariableDeclaration(noeud) ||
    ts.isPropertyAssignment(noeud) ||
    ts.isPropertyDeclaration(noeud);
  return porteNom && ts.isIdentifier(noeud.name) ? noeud.name.text : null;
}

/**
 * Le nom d'une fonction, pris sur elle ou sur ce qui la reçoit : `const nom = () => …`, ou
 * `const Fiche = memo(() => …)` quand elle est enveloppée par un appel.
 */
function nomDe(noeud) {
  if (noeud.name !== undefined && ts.isIdentifier(noeud.name)) return noeud.name.text;
  if (ts.isConstructorDeclaration(noeud)) return "constructor";
  const parent = noeud.parent;
  const enveloppe = ts.isCallExpression(parent) ? parent.parent : parent;
  return nomPorte(enveloppe) ?? "(sans nom)";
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
const ATTRIBUTS_LUS = new Set([
  "alt",
  "aria-description",
  "aria-label",
  "aria-placeholder",
  "aria-roledescription",
  "aria-valuetext",
  "placeholder",
  "title",
]);

/** Les opérateurs dont un côté peut être le texte affiché : `a + "…"`, `x || "…"`, `c && "…"`. */
const COLLE_OU_CHOISIT = new Set([
  ts.SyntaxKind.PlusToken,
  ts.SyntaxKind.BarBarToken,
  ts.SyntaxKind.QuestionQuestionToken,
]);

/**
 * Les textes qu'une expression peut afficher : un littéral, un gabarit, les branches d'un choix,
 * les morceaux d'un collage. On n'entre pas dans un appel : `t("cle")` porte une clé, pas un texte.
 */
function textesAffiches(expression) {
  if (ts.isStringLiteral(expression) || ts.isNoSubstitutionTemplateLiteral(expression)) {
    return [expression.text];
  }
  if (ts.isParenthesizedExpression(expression)) return textesAffiches(expression.expression);
  if (ts.isTemplateExpression(expression)) {
    const morceaux = [expression.head.text, ...expression.templateSpans.map((s) => s.literal.text)];
    const dedans = expression.templateSpans.flatMap((s) => textesAffiches(s.expression));
    return [morceaux.join(" "), ...dedans];
  }
  if (ts.isConditionalExpression(expression)) {
    return [...textesAffiches(expression.whenTrue), ...textesAffiches(expression.whenFalse)];
  }
  if (!ts.isBinaryExpression(expression)) return [];
  const operateur = expression.operatorToken.kind;
  if (operateur === ts.SyntaxKind.AmpersandAmpersandToken) return textesAffiches(expression.right);
  if (!COLLE_OU_CHOISIT.has(operateur)) return [];
  return [...textesAffiches(expression.left), ...textesAffiches(expression.right)];
}

/** L'expression qu'un bout d'écran affiche : entre deux balises, ou dans un attribut lu. */
function expressionAffichee(noeud, source) {
  if (ts.isJsxExpression(noeud)) {
    const entreBalises = ts.isJsxElement(noeud.parent) || ts.isJsxFragment(noeud.parent);
    return entreBalises ? noeud.expression : undefined;
  }
  if (!ts.isJsxAttribute(noeud) || !ATTRIBUTS_LUS.has(noeud.name.getText(source))) return undefined;
  const valeur = noeud.initializer;
  if (valeur === undefined) return undefined;
  return ts.isJsxExpression(valeur) ? valeur.expression : valeur;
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
    if (ts.isJsxText(noeud)) noter(noeud, noeud.text);
    const affichee = expressionAffichee(noeud, source);
    if (affichee !== undefined) {
      textesAffiches(affichee).forEach((texte) => {
        noter(noeud, texte);
      });
    }
    ts.forEachChild(noeud, visiter);
  };
  visiter(source);
  return resultat;
}

const deja = new Map();

function mesurer(chemin, texte) {
  const connu = deja.get(chemin);
  if (connu?.texte === texte) return connu.mesure;
  const source = lire(chemin, texte);
  const commentaires = new Map();
  const lignes = lignesDeCode(source, commentaires);
  const mesure = {
    lignes: lignes.size,
    fonctions: fonctions(source, lignes),
    textes: /\.[jt]sx$/.test(chemin) ? textesEnDur(source) : [],
    commentaires: [...commentaires.values()].sort((x, y) => x.start - y.start),
  };
  deja.set(chemin, { texte, mesure });
  return mesure;
}

module.exports = { mesurer };
