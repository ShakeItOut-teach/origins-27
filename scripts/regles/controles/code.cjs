// Contrôles du code : taille et complexité (C-03), langage (C-01), textes en dur (F-07),
// fonction Supabase (B-04).
//
// Un écart : { regle, fichier, detail?, ligne?, message, poids? }.
// `regle` nomme la règle et ce qui est mesuré (« C-03/fonction »). `detail` dit quoi dans le
// fichier (le nom de la fonction, le texte) : le registre de dette compte par fichier ET par
// détail, pour qu'un écart corrigé ne laisse pas sa place à un écart nouveau. `poids` dit de
// combien le plafond est dépassé (1 par défaut).
const { mesurer } = require("../mesures.cjs");

const PLAFONDS = {
  fichier: 400,
  fichierDeTest: 800,
  fonction: 80,
  composant: 150,
  chemins: 15,
  profondeur: 4,
  parametres: 5,
  fonctionServeur: 120,
};

const DOSSIERS_DU_JEU = /^(packages\/[^/]+\/src|supabase\/functions)\//;
/** La barrière se mesure elle-même : elle n'a droit à aucune exception. */
const DOSSIER_DE_LA_BARRIERE = /^scripts\/regles\//;

const estTest = (chemin) => /\.test\.(tsx?|cjs)$/.test(chemin);
const estMesure = (chemin) =>
  (DOSSIERS_DU_JEU.test(chemin) && /\.tsx?$/.test(chemin) && !chemin.endsWith(".d.ts")) ||
  (DOSSIER_DE_LA_BARRIERE.test(chemin) && chemin.endsWith(".cjs"));
const estComposant = (chemin, nom) => chemin.endsWith(".tsx") && /^[A-Z]/.test(nom);

/** Un écart de dépassement, ou rien si la mesure tient sous le plafond. */
function depassement(ou, quoi, mesure, plafond) {
  if (mesure <= plafond) return [];
  const message = `${quoi} : ${String(mesure)}, plafond ${String(plafond)}`;
  return [{ ...ou, poids: mesure - plafond, message }];
}

function ecartsDUneFonction(chemin, f) {
  const max = estComposant(chemin, f.nom) ? PLAFONDS.composant : PLAFONDS.fonction;
  const ou = (regle) => ({ regle, fichier: chemin, detail: f.nom, ligne: f.ligne });
  const nom = `« ${f.nom} »`;
  return [
    ...depassement(ou("C-03/fonction"), `lignes de ${nom}`, f.lignes, max),
    ...depassement(ou("C-03/chemins"), `chemins de ${nom}`, f.chemins, PLAFONDS.chemins),
    ...depassement(
      ou("C-03/profondeur"),
      `imbrication de ${nom}`,
      f.profondeur,
      PLAFONDS.profondeur,
    ),
    ...depassement(
      ou("C-03/parametres"),
      `paramètres de ${nom}`,
      f.parametres,
      PLAFONDS.parametres,
    ),
  ];
}

function ecartsDUnFichier({ chemin, texte }) {
  const mesure = mesurer(chemin, texte);
  const plafond = estTest(chemin) ? PLAFONDS.fichierDeTest : PLAFONDS.fichier;
  const ecarts = depassement(
    { regle: "C-03/fichier", fichier: chemin, ligne: 1 },
    "lignes de code du fichier",
    mesure.lignes,
    plafond,
  );
  // Un fichier de test est fait de longs blocs `describe` : seule sa taille compte.
  if (estTest(chemin)) return ecarts;
  ecarts.push(...mesure.fonctions.flatMap((f) => ecartsDUneFonction(chemin, f)));
  for (const t of mesure.textes) {
    ecarts.push({
      regle: "F-07/texte",
      fichier: chemin,
      detail: `« ${t.texte} »`,
      ligne: t.ligne,
      message: `texte écrit en dur : « ${t.texte} »`,
    });
  }
  return ecarts;
}

/** C-03 : des fichiers et des fonctions courts. F-07 : aucun texte en dur dans un écran. */
function codeDuJeu(fichiers) {
  return fichiers.filter((f) => estMesure(f.chemin)).flatMap(ecartsDUnFichier);
}

/** Ce que le code du jeu a le droit de contenir. Tout le reste échappe à un contrôle. */
const ADMIS = /\.(ts|tsx|css)$/;

/**
 * C-01 : le code du jeu s'écrit en TypeScript, là où le lint, les types et les mesures le
 * contrôlent. Une table en `.json`, un script en `.cjs` ou tout autre format n'y a pas sa place.
 */
function langage(fichiers) {
  return fichiers
    .filter((f) => DOSSIERS_DU_JEU.test(f.chemin) && !ADMIS.test(f.chemin))
    .map((f) => ({
      regle: "C-01",
      fichier: f.chemin,
      message:
        "le code du jeu ne contient que des .ts, .tsx et .css : ce fichier échappe aux contrôles",
    }));
}

/** B-04 : la fonction Supabase ne contient aucune logique. */
function fonctionServeur(fichiers) {
  return fichiers
    .filter((f) => /^supabase\/functions\/.*\.ts$/.test(f.chemin))
    .flatMap(({ chemin, texte }) =>
      depassement(
        { regle: "B-04/taille", fichier: chemin, ligne: 1 },
        "lignes de code de la fonction Supabase",
        mesurer(chemin, texte).lignes,
        PLAFONDS.fonctionServeur,
      ),
    );
}

module.exports = { PLAFONDS, codeDuJeu, fonctionServeur, langage };
