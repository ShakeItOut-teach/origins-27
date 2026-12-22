// Lire du SQL sans se laisser tromper : un commentaire, un texte ou le corps d'une fonction ne
// sont pas des instructions, même s'ils contiennent un `;`, un `$$` ou un `create table`.

const BALISE = /^\$(?:[A-Za-z_][A-Za-z0-9_]*)?\$/;
const LETTRE_DE_NOM = /[A-Za-z0-9_$]/;

function apres(texte, marque, depuis, limite) {
  const ou = texte.indexOf(marque, depuis);
  return ou === -1 || ou + marque.length > limite ? limite : ou + marque.length;
}

function finDeBloc(texte, debut, limite) {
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

const estTexteE = (texte, debut) =>
  /[eE]/.test(texte[debut - 1] ?? "") && !LETTRE_DE_NOM.test(texte[debut - 2] ?? "");

function finDeCitation(texte, debut, limite) {
  const guillemet = texte[debut];
  const echappe = guillemet === "'" && estTexteE(texte, debut);
  let i = debut + 1;
  while (i < limite) {
    if (echappe && texte[i] === "\\") i += 2;
    else if (texte[i] !== guillemet) i += 1;
    else if (texte[i + 1] === guillemet) i += 2;
    else return i + 1;
  }
  return limite;
}

function corps(texte, i, limite) {
  if (texte[i] !== "$" || LETTRE_DE_NOM.test(texte[i - 1] ?? "")) return null;
  const balise = BALISE.exec(texte.slice(i, i + 80))?.[0];
  if (balise === undefined) return null;
  const debut = i + balise.length;
  const ferme = texte.indexOf(balise, debut);
  if (ferme === -1 || ferme + balise.length > limite) {
    return { fin: limite, sorte: "corps", dedans: [debut, limite] };
  }
  return { fin: ferme + balise.length, sorte: "corps", dedans: [debut, ferme] };
}

function morceau(texte, i, limite = texte.length) {
  if (texte.startsWith("--", i)) {
    return { fin: apres(texte, "\n", i, limite), sorte: "commentaire" };
  }
  if (texte.startsWith("/*", i)) return { fin: finDeBloc(texte, i, limite), sorte: "commentaire" };
  if (texte[i] === "'") return { fin: finDeCitation(texte, i, limite), sorte: "texte" };
  if (texte[i] === '"') return { fin: finDeCitation(texte, i, limite), sorte: "nom" };
  return corps(texte, i, limite);
}

function garde(texte, i, { fin, sorte }) {
  if (sorte === "texte") return fin - i === 2 ? "''" : " 'texte' ";
  if (sorte === "nom") return texte.slice(i + 1, fin - 1);
  if (sorte === "corps") return " $corps$ ";
  return " ";
}

function instructions(texte) {
  const brutes = [];
  let courante = "";
  let i = 0;
  while (i < texte.length) {
    const cite = morceau(texte, i);
    if (cite !== null) {
      courante += garde(texte, i, cite);
      i = cite.fin;
    } else if (texte[i] === ";") {
      brutes.push(courante);
      courante = "";
      i += 1;
    } else {
      courante += texte[i];
      i += 1;
    }
  }
  brutes.push(courante);
  return brutes
    .map((instruction) => instruction.replace(/\s+/g, " ").trim().toLowerCase())
    .filter((instruction) => instruction !== "");
}

function commentRanges(texte, debut = 0, limite = texte.length) {
  const ranges = [];
  let i = debut;
  while (i < limite) {
    const trouve = morceau(texte, i, limite);
    if (trouve === null) {
      i += 1;
      continue;
    }
    if (trouve.sorte === "commentaire") ranges.push({ start: i, end: trouve.fin });
    if (trouve.sorte === "corps") ranges.push(...commentRanges(texte, ...trouve.dedans));
    i = trouve.fin;
  }
  return ranges;
}

/** Retire les parenthèses et ce qu'elles contiennent, emboîtées comprises : `f (numeric(10,2))` → `f`. */
function sansParentheses(texte) {
  let reste = texte;
  while (/\([^()]*\)/.test(reste)) reste = reste.replace(/\([^()]*\)/g, " ");
  return reste;
}

/** Ce qui est écrit dans la première paire de parenthèses, emboîtées comprises. */
function entreParentheses(texte) {
  const debut = texte.indexOf("(");
  if (debut === -1) return "";
  let ouvertes = 0;
  for (let i = debut; i < texte.length; i += 1) {
    if (texte[i] === "(") ouvertes += 1;
    if (texte[i] === ")") ouvertes -= 1;
    if (ouvertes === 0)
      return texte
        .slice(debut + 1, i)
        .replace(/\s+/g, " ")
        .trim();
  }
  return texte.slice(debut + 1).trim();
}

/** Les objets nommés dans un bout d'instruction : `public.a (int), b` → public.a, public.b. */
function objets(texte) {
  return sansParentheses(texte)
    .split(",")
    .map((nom) => /([a-z0-9_]+\.)?([a-z0-9_]+)\s*$/.exec(nom.trim()))
    .filter((trouve) => trouve !== null)
    .map(([, schema, nom]) => ({
      nom: `${schema ?? "public."}${nom}`,
      complet: schema !== undefined,
    }));
}

/** Coupe aux virgules qui ne sont pas dans une parenthèse : `a numeric(10,2), b int` → 2 morceaux. */
function couperAuxVirgules(texte) {
  const morceaux = [];
  let ouvertes = 0;
  let courant = "";
  for (const signe of texte) {
    if (signe === "(") ouvertes += 1;
    if (signe === ")") ouvertes -= 1;
    if (signe === "," && ouvertes === 0) {
      morceaux.push(courant);
      courant = "";
    } else {
      courant += signe;
    }
  }
  return [...morceaux, courant];
}

/**
 * Les paramètres d'une fonction, réduits à ce qui fait deux fonctions différentes : sans les
 * espaces de mise en page ni les valeurs par défaut.
 */
function signature(parametres) {
  return couperAuxVirgules(parametres)
    .map((parametre) =>
      parametre
        .replace(/\s+(?:default\b|=).*$/, "")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter((parametre) => parametre !== "")
    .join(", ");
}

module.exports = { commentRanges, entreParentheses, instructions, objets, signature };
