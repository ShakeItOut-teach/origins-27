// Contrôles de la base de données : règles d'accès (B-09), fonctions fermées (B-10),
// migrations jamais retouchées (B-11).
// On lit toutes les migrations dans l'ordre : ce qui compte est l'état final de la base.
// Ce contrôle lit des instructions, pas le corps des fonctions : les noms de tables écrits en
// entier dans un corps et le choix du rôle servi restent au gardien (docs/regles/backend.md).

const ROLES_DES_JOUEURS = ["public", "anon", "authenticated"];

/** Coupe du SQL en instructions, sans corps de fonction, ni commentaires, ni guillemets. */
function instructions(texte) {
  return texte
    .replace(/\$([A-Za-z0-9_]*)\$[\s\S]*?\$\1\$/g, " $corps$ ")
    .replace(/--[^\n]*/g, " ")
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .split(";")
    .map((instruction) => instruction.replace(/"/g, "").replace(/\s+/g, " ").trim().toLowerCase())
    .filter((instruction) => instruction !== "");
}

/** Les objets nommés dans un bout d'instruction : `public.a (int), b` → public.a, public.b. */
function objets(texte) {
  return texte
    .replace(/\([^)]*\)/g, " ")
    .split(",")
    .map((nom) => /([a-z0-9_]+\.)?([a-z0-9_]+)\s*$/.exec(nom.trim()))
    .filter((trouve) => trouve !== null)
    .map(([, schema, nom]) => ({
      nom: `${schema ?? "public."}${nom}`,
      complet: schema !== undefined,
    }));
}

const rolesNommes = (texte) =>
  ROLES_DES_JOUEURS.filter((role) => new RegExp(`\\b${role}\\b`).test(texte));

function nouvelEtat() {
  return { tables: new Map(), routines: new Map(), ecarts: [] };
}

function nomIncomplet(etat, chemin, objet) {
  if (objet.complet) return;
  etat.ecarts.push({
    regle: "B-10/nom",
    fichier: chemin,
    detail: objet.nom,
    message: `${objet.nom} est créé sans son schéma : écris « public.… » en entier`,
  });
}

function tableCreee(etat, chemin, [, noms]) {
  const [objet] = objets(noms);
  nomIncomplet(etat, chemin, objet);
  etat.tables.set(objet.nom, { chemin, protegee: false });
}

function accesRegle(etat, _chemin, [, noms, sens]) {
  const table = etat.tables.get(objets(noms)[0].nom);
  if (table) table.protegee = sens === "enable";
}

function routineCreee(etat, chemin, [, noms], instruction) {
  const [objet] = objets(noms);
  nomIncomplet(etat, chemin, objet);
  const avant = etat.routines.get(objet.nom);
  etat.routines.set(objet.nom, {
    chemin,
    privilegiee: instruction.includes("security definer"),
    cheminVide: /set search_path\s*(?:=|to)\s*''/.test(instruction),
    // `create or replace` garde les droits déjà réglés.
    retiree: new Set(avant?.retiree ?? []),
  });
}

function routineChangee(etat, _chemin, [, noms], instruction) {
  const routine = etat.routines.get(objets(noms)[0].nom);
  if (!routine) return;
  if (instruction.includes("security definer")) routine.privilegiee = true;
  if (instruction.includes("security invoker")) routine.privilegiee = false;
  if (/set search_path\s*(?:=|to)\s*''/.test(instruction)) routine.cheminVide = true;
  else if (/\bsearch_path\b/.test(instruction)) routine.cheminVide = false;
}

function droitsRetires(etat, _chemin, [, noms, roles]) {
  for (const objet of objets(noms)) {
    const routine = etat.routines.get(objet.nom);
    rolesNommes(roles).forEach((role) => routine?.retiree.add(role));
  }
}

function droitsDonnes(etat, _chemin, [, noms, roles]) {
  for (const objet of objets(noms)) {
    const routine = etat.routines.get(objet.nom);
    rolesNommes(roles).forEach((role) => routine?.retiree.delete(role));
  }
}

const oublier =
  (registre) =>
  (etat, _chemin, [, noms]) => {
    objets(noms).forEach((objet) => etat[registre].delete(objet.nom));
  };

const ROUTINE = "(?:function|procedure|routine)";
/** Chaque forme d'instruction qui change l'accès, et ce qu'elle fait à l'état de la base. */
const FORMES = [
  [/^create (?:or replace )?(?:unlogged )?table (?:if not exists )?([a-z0-9_.]+)/, tableCreee],
  [
    /^alter table (?:if exists )?(?:only )?([a-z0-9_.]+) (enable|disable) row level security/,
    accesRegle,
  ],
  [/^drop table (?:if exists )?(.+?)(?: cascade| restrict)?$/, oublier("tables")],
  [new RegExp(`^create (?:or replace )?${ROUTINE} ([a-z0-9_.]+)`), routineCreee],
  [new RegExp(`^alter ${ROUTINE} ([a-z0-9_.]+)`), routineChangee],
  [
    new RegExp(`^drop ${ROUTINE} (?:if exists )?(.+?)(?: cascade| restrict)?$`),
    oublier("routines"),
  ],
  [new RegExp(`^revoke .+ on ${ROUTINE} (.+) from (.+)$`), droitsRetires],
  [new RegExp(`^grant .+ on ${ROUTINE} (.+) to (.+)$`), droitsDonnes],
];

function lireInstruction(etat, chemin, instruction) {
  for (const [forme, effet] of FORMES) {
    const trouve = forme.exec(instruction);
    if (trouve) {
      effet(etat, chemin, trouve, instruction);
      return;
    }
  }
}

function ecartsDesTables(tables) {
  return [...tables]
    .filter(([, table]) => !table.protegee)
    .map(([nom, table]) => ({
      regle: "B-09/rls",
      fichier: table.chemin,
      detail: nom,
      message: `la table ${nom} n'a pas ses règles d'accès activées (enable row level security)`,
    }));
}

function ecartsDesRoutines(routines) {
  const ecarts = [];
  for (const [nom, routine] of routines) {
    const ou = { fichier: routine.chemin, detail: nom };
    if (routine.privilegiee && !routine.cheminVide) {
      const message = `${nom} est « security definer » sans « set search_path = '' »`;
      ecarts.push({ ...ou, regle: "B-10/search_path", message });
    }
    const ouverte = ROLES_DES_JOUEURS.filter((role) => !routine.retiree.has(role));
    if (ouverte.length > 0) {
      const message = `${nom} peut encore être appelée par : ${ouverte.join(", ")} (revoke)`;
      ecarts.push({ ...ou, regle: "B-10/droits", message });
    }
  }
  return ecarts;
}

/** B-09 : chaque table a ses règles d'accès. B-10 : des fonctions de base fermées. */
function accesDeLaBase(migrations) {
  const etat = nouvelEtat();
  const dansLOrdre = [...migrations].sort((a, b) => a.chemin.localeCompare(b.chemin));
  for (const { chemin, texte } of dansLOrdre) {
    instructions(texte).forEach((instruction) => {
      lireInstruction(etat, chemin, instruction);
    });
  }
  return [...etat.ecarts, ...ecartsDesTables(etat.tables), ...ecartsDesRoutines(etat.routines)];
}

const NOM_DE_MIGRATION = /^supabase\/migrations\/(\d{14})_[a-z0-9_]+\.sql$/;
const DEJA_SUR_MAIN =
  "une migration déjà sur main ne se modifie pas et ne se supprime pas : écris-en une nouvelle";

function ecartDUneMigration({ etat, chemin }, derniere) {
  if (etat !== "A") return DEJA_SUR_MAIN;
  const date = NOM_DE_MIGRATION.exec(chemin)?.[1];
  if (date === undefined) return "nom attendu : AAAAMMJJHHMMSS_nom_en_minuscules.sql";
  if (date <= derniere) {
    return `sa date doit être postérieure à la dernière migration de main (${derniere})`;
  }
  return null;
}

/**
 * B-11 : des migrations en avant, jamais retouchées.
 * `avant` : les chemins des migrations déjà sur `main`. `changements` : ce qui a bougé depuis.
 */
function migrations(avant, changements) {
  const derniere = avant
    .map((chemin) => NOM_DE_MIGRATION.exec(chemin)?.[1] ?? "")
    .reduce((max, date) => (date > max ? date : max), "");
  return changements
    .filter((changement) => changement.chemin.startsWith("supabase/migrations/"))
    .map((changement) => ({ changement, message: ecartDUneMigration(changement, derniere) }))
    .filter(({ message }) => message !== null)
    .map(({ changement, message }) => ({ regle: "B-11", fichier: changement.chemin, message }));
}

module.exports = { accesDeLaBase, migrations };
