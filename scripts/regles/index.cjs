// `pnpm regles` : les contrôles du livre de règles (docs/regles) qu'une machine sait faire.
// `pnpm dette`  : met le registre de dette à jour — à la baisse seulement.
const fs = require("node:fs");
const path = require("node:path");
const git = require("./git.cjs");
const controles = require("./controles.cjs");

const RACINE = path.resolve(__dirname, "..", "..");
const REGISTRE = "docs/regles/dette.json";
const REGISTRE_ESLINT = "eslint-suppressions.json";
const TAILLE_MAX_LUE = 2 * 1024 * 1024;

process.chdir(RACINE);

function lireTexte(chemin) {
  try {
    if (fs.statSync(chemin).size > TAILLE_MAX_LUE) return null;
    return fs.readFileSync(chemin, "utf8");
  } catch {
    return null;
  }
}

function lireJson(texte, parDefaut) {
  return texte === null ? parDefaut : JSON.parse(texte);
}

/** Les fichiers du dépôt encore présents sur le disque, avec leur texte. */
function fichiersLus() {
  return git
    .fichiers()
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

function afficher(ecart) {
  const ou = ecart.ligne === undefined ? ecart.fichier : `${ecart.fichier}:${String(ecart.ligne)}`;
  console.error(`  ✗ ${ecart.regle.padEnd(16)} ${ou}\n      ${ecart.message}`);
}

function resumeDeLaDette(mesure, aConstruire) {
  const lignes = Object.entries(mesure).map(([regle, parFichier]) => {
    const fichiers = Object.keys(parFichier).length;
    return `  ${regle.padEnd(18)} ${String(fichiers).padStart(3)} fichier${fichiers > 1 ? "s" : ""}`;
  });
  const fichiers = new Set(Object.values(mesure).flatMap((parFichier) => Object.keys(parFichier)));
  if (lignes.length === 0 && aConstruire.length === 0) {
    console.log("Dette : zéro. Le code respecte toutes les règles contrôlées par la machine.");
    return;
  }
  console.log(`Dette restante — ${String(fichiers.size)} fichiers à remettre aux règles :`);
  lignes.forEach((ligne) => {
    console.log(ligne);
  });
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
  const changements = git.changements(base);

  const avecDette = [
    ...controles.codeDuJeu(fichiers),
    ...controles.fonctionServeur(fichiers),
    ...controles.feuillesDeStyle(fichiers),
    ...controles.accesDeLaBase(
      fichiers.filter((f) => /^supabase\/migrations\/.*\.sql$/.test(f.chemin)),
    ),
  ];

  const registre = lireJson(lireTexte(REGISTRE), { ecarts: {}, controles_a_construire: [] });
  if (noter) {
    registre.ecarts = controles.ranger(controles.compter(avecDette));
    fs.writeFileSync(REGISTRE, `${JSON.stringify(registre, null, 2)}\n`);
    console.log(`Registre mis à jour : ${REGISTRE}`);
  }
  const { mesure, nouveaux, aRetirer } = controles.comparerAuRegistre(avecDette, registre.ecarts);

  const paquets = changements
    .filter((c) => /(^|\/)package\.json$/.test(c.chemin))
    .map((c) => ({
      chemin: c.chemin,
      avant: git.avant(base, c.chemin),
      apres: lireTexte(c.chemin),
    }));

  const erreurs = [
    ...controles.secrets(fichiers),
    ...controles.controlesAffaiblis(fichiers),
    ...controles.migrations(git.fichiersAvant(base, "supabase/migrations"), changements),
    ...controles.dependances(paquets, changements),
    ...controles.gardeFous(changements),
    ...nouveaux,
  ];

  // La dette ne peut que baisser : on compare les deux registres à ce qui est déjà sur main.
  const registreAvant = git.avant(base, REGISTRE);
  if (registreAvant !== null) {
    const avant = JSON.parse(registreAvant);
    erreurs.push(
      ...controles.detteQuiBaisse(avant.ecarts, registre.ecarts, REGISTRE),
      ...controlesAjoutes(avant.controles_a_construire, registre.controles_a_construire),
    );
  }
  const eslintAvant = git.avant(base, REGISTRE_ESLINT);
  const eslintApres = lireTexte(REGISTRE_ESLINT);
  if (eslintAvant !== null && eslintApres !== null) {
    erreurs.push(
      ...controles.detteQuiBaisse(
        controles.registreEslint(eslintAvant),
        controles.registreEslint(eslintApres),
        REGISTRE_ESLINT,
      ),
    );
  }

  if (erreurs.length > 0) {
    console.error(`Règles enfreintes (docs/regles) — ${String(erreurs.length)} :`);
    erreurs.forEach(afficher);
  }
  if (aRetirer.length > 0) {
    console.error(
      "La dette a baissé : le registre doit le dire. Lance `pnpm dette`, puis recommence.",
    );
    for (const { regle, fichier, permis, reel } of aRetirer) {
      console.error(`  ${regle.padEnd(16)} ${fichier} : ${String(permis)} → ${String(reel)}`);
    }
  }
  resumeDeLaDette(mesure, registre.controles_a_construire);
  if (erreurs.length > 0 || aRetirer.length > 0) process.exit(1);
  console.log("Règles : rien d'enfreint.");
}

principal();
