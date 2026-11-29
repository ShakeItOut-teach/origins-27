// Contrôles de la base de données : règles d'accès (B-09), fonctions fermées (B-10),
// migrations jamais retouchées (B-11).
// On lit toutes les migrations dans l'ordre : ce qui compte est l'état final de la base.
// Ce contrôle lit des instructions, pas le corps des fonctions : du SQL fabriqué à l'exécution,
// les tables nommées dans un corps et le choix du rôle servi restent au gardien
// (docs/regles/backend.md).
const { entreParentheses, instructions, objets, signature } = require("./sql.cjs");

const ROLES_DES_JOUEURS = ["public", "anon", "authenticated"];
const NOM = "([a-z0-9_.]+)";
const ROUTINE = "(?:function|procedure|routine)";

const rolesNommes = (texte) =>
  ROLES_DES_JOUEURS.filter((role) => new RegExp(`\\b${role}\\b`).test(texte));
const schemaDe = (nom) => nom.split(".")[0];

function signaler(etat, chemin, { regle, nom, message }) {
  etat.ecarts.push({ regle, fichier: chemin, detail: nom, message });
}

function nomIncomplet(etat, chemin, objet) {
  if (objet.complet) return;
  const message = `${objet.nom} est créé sans son schéma : écris « public.… » en entier`;
  signaler(etat, chemin, { regle: "B-10/nom", nom: objet.nom, message });
}

/** Change le nom sous lequel un objet est suivi : `rename to`, `set schema`. */
function deplacer(registre, ancien, suite) {
  const objet = registre.get(ancien);
  const renomme = /\brename to ([a-z0-9_]+)/.exec(suite)?.[1];
  const schema = /\bset schema ([a-z0-9_]+)/.exec(suite)?.[1];
  if (objet === undefined || (renomme === undefined && schema === undefined)) return;
  registre.delete(ancien);
  registre.set(`${schema ?? schemaDe(ancien)}.${renomme ?? ancien.split(".")[1]}`, objet);
}

function tableCreee(etat, chemin, [, noms]) {
  const [objet] = objets(noms);
  nomIncomplet(etat, chemin, objet);
  etat.tables.set(objet.nom, { chemin, protegee: false });
}

/** Un `alter table` peut faire plusieurs choses : on lit chacune, la dernière l'emporte. */
function tableChangee(etat, _chemin, [, noms, suite]) {
  const nom = objets(noms)[0].nom;
  const table = etat.tables.get(nom);
  if (table === undefined) return;
  const ouvre = suite.lastIndexOf("disable row level security");
  const ferme = suite.lastIndexOf("enable row level security");
  if (ouvre !== -1 || ferme !== -1) table.protegee = ferme > ouvre;
  deplacer(etat.tables, nom, suite);
}

const LIT_COMME_SON_LECTEUR = /security_invoker\s*=\s*(?:true|on)\b/;

function vueCreee(etat, chemin, [, materialisee, noms], instruction) {
  const [objet] = objets(noms);
  nomIncomplet(etat, chemin, objet);
  etat.vues.set(objet.nom, {
    chemin,
    materialisee: materialisee !== undefined,
    sure: LIT_COMME_SON_LECTEUR.test(instruction),
  });
}

/** `alter view … set (security_invoker = …)` : le réglage peut venir, ou partir, après coup. */
function vueChangee(etat, _chemin, [, noms, suite]) {
  const nom = objets(noms)[0].nom;
  const vue = etat.vues.get(nom);
  if (vue === undefined) return;
  if (/\bsecurity_invoker\b/.test(suite)) vue.sure = LIT_COMME_SON_LECTEUR.test(suite);
  deplacer(etat.vues, nom, suite);
}

const CHEMIN_VIDE = /set search_path\s*(?:=|to)\s*''(?!\s*,)/;
const SECONDE_VERSION =
  "existe déjà avec d'autres paramètres : une seconde version resterait ouverte. Recopie les paramètres tels quels, ou choisis un autre nom";

function routineCreee(etat, chemin, [, noms], instruction) {
  const [objet] = objets(noms);
  nomIncomplet(etat, chemin, objet);
  const avant = etat.routines.get(objet.nom);
  const parametres = signature(entreParentheses(instruction));
  if (avant !== undefined && avant.parametres !== parametres) {
    const message = `${objet.nom} ${SECONDE_VERSION}`;
    signaler(etat, chemin, { regle: "B-10/nom", nom: objet.nom, message });
  }
  etat.routines.set(objet.nom, {
    chemin,
    parametres,
    privilegiee: instruction.includes("security definer"),
    cheminVide: CHEMIN_VIDE.test(instruction),
    // `create or replace` garde les droits déjà réglés.
    retiree: new Set(avant?.retiree ?? []),
  });
}

function routineChangee(etat, _chemin, [, noms, suite]) {
  const nom = objets(noms)[0].nom;
  const routine = etat.routines.get(nom);
  if (routine === undefined) return;
  if (suite.includes("security definer")) routine.privilegiee = true;
  if (suite.includes("security invoker")) routine.privilegiee = false;
  if (CHEMIN_VIDE.test(suite)) routine.cheminVide = true;
  else if (/\bsearch_path\b|\breset all\b/.test(suite)) routine.cheminVide = false;
  deplacer(etat.routines, nom, suite);
}

/** Retire (`revoke`) ou rend (`grant`) le droit d'appel aux rôles des joueurs. */
function reglerLesDroits(routines, sens, roles) {
  for (const routine of routines) {
    for (const role of rolesNommes(roles)) {
      if (sens === "revoke") routine.retiree.add(role);
      else routine.retiree.delete(role);
    }
  }
}

function droitsDeQuelquesUnes(etat, _chemin, [, sens, noms, roles]) {
  const visees = objets(noms)
    .map((objet) => etat.routines.get(objet.nom))
    .filter((routine) => routine !== undefined);
  reglerLesDroits(visees, sens, roles);
}

function droitsDeToutes(etat, _chemin, [, sens, schema, roles]) {
  const visees = [...etat.routines]
    .filter(([nom]) => schemaDe(nom) === schema)
    .map(([, routine]) => routine);
  reglerLesDroits(visees, sens, roles);
}

function oublier(registre) {
  return (etat, _chemin, [, noms]) => {
    objets(noms).forEach((objet) => etat[registre].delete(objet.nom));
  };
}

const RETIRE = "(?: cascade| restrict)?$";
const DROITS = "^(revoke|grant) .+ on";
const VUE = "(?:materialized )?view";
/** Chaque forme d'instruction qui change l'accès, et ce qu'elle fait à l'état de la base. */
const FORMES = [
  [new RegExp(`^create (?:or replace )?(?:unlogged )?table (?:if not exists )?${NOM}`), tableCreee],
  [new RegExp(`^alter table (?:if exists )?(?:only )?${NOM} (.+)$`), tableChangee],
  [new RegExp(`^drop table (?:if exists )?(.+?)${RETIRE}`), oublier("tables")],
  [new RegExp(`^create (?:or replace )?(materialized )?view (?:if not exists )?${NOM}`), vueCreee],
  [new RegExp(`^alter ${VUE} (?:if exists )?${NOM} (.+)$`), vueChangee],
  [new RegExp(`^drop ${VUE} (?:if exists )?(.+?)${RETIRE}`), oublier("vues")],
  [new RegExp(`^create (?:or replace )?${ROUTINE} ${NOM}`), routineCreee],
  [new RegExp(`^alter ${ROUTINE} ${NOM}(.*)$`), routineChangee],
  [new RegExp(`^drop ${ROUTINE} (?:if exists )?(.+?)${RETIRE}`), oublier("routines")],
  [
    new RegExp(`${DROITS} all ${ROUTINE}s in schema ([a-z0-9_]+) (?:from|to) (.+)$`),
    droitsDeToutes,
  ],
  [new RegExp(`${DROITS} ${ROUTINE} (.+) (?:from|to) (.+)$`), droitsDeQuelquesUnes],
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

const VUE_OUVERTE =
  "lirait les tables sans leurs règles d'accès : déclare-la « with (security_invoker = true) »";
const VUE_MATERIALISEE =
  "garde une copie des données hors des règles d'accès : une vue matérialisée n'est pas permise";

function ecartsDesVues(vues) {
  return [...vues]
    .filter(([, vue]) => vue.materialisee || !vue.sure)
    .map(([nom, vue]) => ({
      regle: "B-09/vue",
      fichier: vue.chemin,
      detail: nom,
      message: `la vue ${nom} ${vue.materialisee ? VUE_MATERIALISEE : VUE_OUVERTE}`,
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
  const etat = { tables: new Map(), vues: new Map(), routines: new Map(), ecarts: [] };
  const dansLOrdre = [...migrations].sort((a, b) => a.chemin.localeCompare(b.chemin));
  for (const { chemin, texte } of dansLOrdre) {
    instructions(texte).forEach((instruction) => {
      lireInstruction(etat, chemin, instruction);
    });
  }
  return [
    ...etat.ecarts,
    ...ecartsDesTables(etat.tables),
    ...ecartsDesVues(etat.vues),
    ...ecartsDesRoutines(etat.routines),
  ];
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
