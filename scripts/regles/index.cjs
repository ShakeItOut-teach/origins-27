// `pnpm regles` : les contrôles du livre de règles (docs/regles) qu'une machine sait faire.
// `pnpm dette`  : met le registre de dette à jour — à la baisse seulement.
const fs = require("node:fs");
const path = require("node:path");
const git = require("./git.cjs");
const controles = require("./controles.cjs");

const RACINE = path.resolve(__dirname, "..", "..");
const REGISTRE = "docs/regles/dette.json";
const REGISTRE_ESLINT = "eslint-suppressions.json";
const VERROU = "pnpm-lock.yaml";

process.chdir(RACINE);

/** Le texte d'un fichier, ou `null` s'il n'est plus sur le disque. Toute autre panne remonte. */
function lireTexte(chemin) {
  try {
    return fs.readFileSync(chemin, "utf8");
  } catch (erreur) {
    // Un fichier supprimé du disque reste connu de Git tant que le commit n'est pas fait.
    if (erreur.code === "ENOENT") return null;
    throw erreur;
  }
}

/**
 * Tous les fichiers du dépôt qui se lisent comme du texte. Aucun n'est laissé de côté pour sa
 * taille : un fichier qu'on ne lit pas est un fichier qu'on ne contrôle pas.
 */
function fichiersLus() {
  return git
    .fichiers()
    .filter((chemin) => !controles.BINAIRE.test(chemin))
    .map((chemin) => ({ chemin, texte: lireTexte(chemin) }))
    .filter((fichier) => fichier.texte !== null);
}

const cleDe = (controle) => `${controle.regle} — ${controle.controle}`;

/** Les contrôles promis par une règle et pas encore construits : la liste ne peut que raccourcir. */
function controlesAjoutes(avant, apres) {
  const connus = new Set(avant.map(cleDe));
  return apres
    .filter((controle) => !connus.has(cleDe(controle)))
    .map((controle) => ({
      regle: "C-02",
      fichier: REGISTRE,
      message: `contrôle « à construire » ajouté : ${cleDe(controle)}`,
    }));
}

/** Les écarts qu'on mesure et dont l'existant est compté dans le registre de dette. */
function ecartsAvecDette(fichiers, lireAvant = () => null) {
  const migrations = fichiers.filter((f) => /^supabase\/migrations\/.*\.sql$/.test(f.chemin));
  return [
    ...controles.codeDuJeu(fichiers),
    ...controles.fonctionServeur(fichiers),
    ...controles.feuillesDeStyle(fichiers),
    ...controles.accesDeLaBase(migrations),
    ...controles.commentaires(fichiers, lireAvant),
  ];
}

/** Les écarts qui n'ont droit à aucune dette : interdits dès aujourd'hui, partout. */
function ecartsSansDette(fichiers, base, changements, adrs) {
  const paquets = changements
    .filter((c) => /(^|\/)package\.json$/.test(c.chemin))
    .map((c) => ({
      chemin: c.chemin,
      avant: git.avant(base, c.chemin),
      apres: lireTexte(c.chemin),
    }));
  const verrouChange = changements.some((c) => c.chemin === VERROU);
  return [
    ...controles.secrets(fichiers),
    ...controles.controlesAffaiblis(fichiers),
    ...controles.langage(fichiers),
    ...controles.migrations(git.fichiersAvant(base, "supabase/migrations"), changements),
    ...controles.dependances({ paquets, verrouChange, adrs }),
    ...controles.gardeFous(changements, adrs),
    ...controles.renvoisManquants(fichiers),
    ...controles.charteRangee(fichiers),
  ];
}

function reglesOuvertes({ base, ancien, registre, adrs, fichiers, changements }) {
  if (adrs.length === 0) return {};
  const controlesAvant = git
    .fichiersAvant(base, "scripts/regles/controles")
    .map((chemin) => git.avant(base, chemin) ?? "");
  const avant = ancien.ecarts;
  const apres = registre.ecarts;
  const regles = controles.reglesOuvrables({ avant, apres, adrs, controlesAvant });
  if (regles.length === 0) return {};
  const lireAvant = (chemin) => git.avant(base, chemin);
  const aLaBase = controles.fichiersALaBase(fichiers, changements, lireAvant);
  const mesure = controles.compter(ecartsAvecDette(aLaBase));
  return Object.fromEntries(regles.map((regle) => [regle, mesure[regle] ?? {}]));
}

function ecartsDesRegistres(contexte) {
  const { base, registre } = contexte;
  const ecarts = [];
  const avant = git.avant(base, REGISTRE);
  if (avant !== null) {
    const ancien = JSON.parse(avant);
    const ouvertes = reglesOuvertes({ ...contexte, ancien });
    ecarts.push(
      ...controles.detteQuiBaisse(ancien.ecarts, registre.ecarts, REGISTRE, ouvertes),
      ...controlesAjoutes(ancien.controles_a_construire, registre.controles_a_construire),
    );
  }
  const eslintAvant = git.avant(base, REGISTRE_ESLINT);
  const eslintApres = lireTexte(REGISTRE_ESLINT);
  if (eslintAvant !== null && eslintApres !== null) {
    const lu = controles.registreEslint;
    ecarts.push(...controles.detteQuiBaisse(lu(eslintAvant), lu(eslintApres), REGISTRE_ESLINT));
  }
  return ecarts;
}

function afficher(ecart) {
  const ou = ecart.ligne === undefined ? ecart.fichier : `${ecart.fichier}:${String(ecart.ligne)}`;
  console.error(`  ✗ ${ecart.regle.padEnd(16)} ${ou}\n      ${ecart.message}`);
}

function resumeDeLaDette(mesure, aConstruire) {
  const regles = Object.entries(mesure);
  if (regles.length === 0 && aConstruire.length === 0) {
    console.log("Dette : zéro. Le code respecte toutes les règles contrôlées par la machine.");
    return;
  }
  const touches = new Set(
    regles.flatMap(([, lignes]) => Object.keys(lignes).map(controles.fichierDe)),
  );
  console.log(`Dette restante — ${String(touches.size)} fichiers à remettre aux règles :`);
  for (const [regle, lignes] of regles) {
    const fichiers = new Set(Object.keys(lignes).map(controles.fichierDe)).size;
    const ecarts = Object.keys(lignes).length;
    console.log(
      `  ${regle.padEnd(18)} ${String(ecarts).padStart(3)} écarts dans ${String(fichiers)} fichiers`,
    );
  }
  if (aConstruire.length > 0) {
    console.log(
      `Contrôles promis par une règle et pas encore construits : ${String(aConstruire.length)}`,
    );
    aConstruire.forEach((controle) => {
      console.log(`  ${cleDe(controle)}`);
    });
  }
}

function principal() {
  const noter = process.argv.includes("--note");
  const fichiers = fichiersLus();
  const base = git.base();
  if (base === null) {
    console.error(
      "Impossible de trouver à quoi comparer ce changement (ni origin/main, ni commit d'avant).",
    );
    process.exit(1);
  }
  console.log(`Changement comparé à ${git.decrire(base)}`);
  const changements = git.changements(base);
  const adrs = controles.textesDesAdrsNouveaux(changements, lireTexte);
  const modifies = new Set(changements.filter((c) => c.etat === "M").map((c) => c.chemin));
  const lireAvant = (chemin) => (modifies.has(chemin) ? git.avant(base, chemin) : null);

  const avecDette = ecartsAvecDette(fichiers, lireAvant);
  const registre = JSON.parse(
    lireTexte(REGISTRE) ?? '{ "ecarts": {}, "controles_a_construire": [] }',
  );
  if (noter) {
    registre.ecarts = controles.ranger(controles.compter(avecDette));
    fs.writeFileSync(REGISTRE, `${JSON.stringify(registre, null, 2)}\n`);
    console.log(`Registre mis à jour : ${REGISTRE}`);
  }
  const { mesure, nouveaux, aRetirer } = controles.comparerAuRegistre(avecDette, registre.ecarts);
  const erreurs = [
    ...ecartsSansDette(fichiers, base, changements, adrs),
    ...nouveaux,
    ...ecartsDesRegistres({ base, registre, adrs, fichiers, changements }),
  ];

  if (erreurs.length > 0) {
    console.error(`Règles enfreintes (docs/regles) — ${String(erreurs.length)} :`);
    erreurs.forEach(afficher);
  }
  if (aRetirer.length > 0) {
    console.error(
      "La dette a baissé : le registre doit le dire. Lance `pnpm dette`, puis recommence.",
    );
    for (const { regle, cle, permis, reel } of aRetirer) {
      console.error(`  ${regle.padEnd(16)} ${cle} : ${String(permis)} → ${String(reel)}`);
    }
  }
  resumeDeLaDette(mesure, registre.controles_a_construire);
  if (erreurs.length > 0 || aRetirer.length > 0) process.exit(1);
  console.log("Règles : rien d'enfreint.");
}

if (require.main === module) principal();

module.exports = { ecartsSansDette };
