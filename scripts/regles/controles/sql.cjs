// Lire du SQL sans se laisser tromper : un commentaire, un texte ou le corps d'une fonction ne
// sont pas des instructions, même s'ils contiennent un `;`, un `$$` ou un `create table`.

const BALISE = /^\$(?:[A-Za-z_][A-Za-z0-9_]*)?\$/;

/** La position juste après la prochaine `marque`, ou la fin du texte si elle manque. */
function apres(texte, marque, depuis) {
  const ou = texte.indexOf(marque, depuis);
  return ou === -1 ? texte.length : ou + marque.length;
}

/** Un texte entre apostrophes ; `''` dedans est une apostrophe, pas la fin. */
function texteEntreApostrophes(texte, debut) {
  let fin = debut + 1;
  while (fin < texte.length) {
    if (texte[fin] !== "'") fin += 1;
    else if (texte[fin + 1] === "'") fin += 2;
    else break;
  }
  // On garde la différence entre le texte vide (`set search_path = ''`) et tout autre texte.
  return { fin: fin + 1, garde: fin === debut + 1 ? "''" : " 'texte' " };
}

/**
 * Si un commentaire, un texte, un nom entre guillemets ou un corps de fonction commence ici :
 * où il finit, et ce qu'on en garde. Sinon `null`.
 */
function morceau(texte, i) {
  if (texte.startsWith("--", i)) return { fin: apres(texte, "\n", i), garde: " " };
  if (texte.startsWith("/*", i)) return { fin: apres(texte, "*/", i + 2), garde: " " };
  if (texte[i] === "'") return texteEntreApostrophes(texte, i);
  if (texte[i] === '"') {
    const fin = apres(texte, '"', i + 1);
    return { fin, garde: texte.slice(i + 1, fin - 1) };
  }
  if (texte[i] !== "$") return null;
  const balise = BALISE.exec(texte.slice(i, i + 80))?.[0];
  if (balise === undefined) return null;
  return { fin: apres(texte, balise, i + balise.length), garde: " $corps$ " };
}

/** Coupe du SQL en instructions, en minuscules, sur une ligne, sans rien de ce qui se cite. */
function instructions(texte) {
  const brutes = [];
  let courante = "";
  let i = 0;
  while (i < texte.length) {
    const cite = morceau(texte, i);
    if (cite !== null) {
      courante += cite.garde;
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

module.exports = { entreParentheses, instructions, objets, signature };
