// Les contrôles du livre de règles (docs/regles) qu'une machine sait faire.
// Chaque contrôle reçoit des textes et renvoie des écarts : il ne lit ni disque ni Git, ce qui
// permet de le tester seul (regles.test.cjs).
//
// Un écart : { regle, fichier, ligne?, message, poids? }.
// `regle` nomme la règle et ce qui est mesuré (« C-03/fichier »). `poids` dit de combien le
// plafond est dépassé (1 par défaut) : c'est lui que le registre de dette additionne.
const { mesurer } = require("./mesures.cjs");

const PLAFONDS = {
  fichier: 400,
  fichierDeTest: 800,
  fonction: 80,
  composant: 150,
  chemins: 15,
  profondeur: 4,
  parametres: 5,
  feuilleDeStyle: 400,
  fonctionServeur: 120,
};

const estTest = (chemin) => /\.test\.tsx?$/.test(chemin);
const estCodeDuJeu = (chemin) =>
  /^(packages\/[^/]+\/src|supabase\/functions)\/.*\.tsx?$/.test(chemin) &&
  !chemin.endsWith(".d.ts");
const estFeuilleDeStyle = (chemin) => /^packages\/client\/src\/.*\.css$/.test(chemin);
const estComposant = (chemin, nom) => chemin.endsWith(".tsx") && /^[A-Z]/.test(nom);

function depassement(regle, fichier, ligne, quoi, mesure, plafond) {
  if (mesure <= plafond) return [];
  return [
    {
      regle,
      fichier,
      ligne,
      poids: mesure - plafond,
      message: `${quoi} : ${String(mesure)}, plafond ${String(plafond)}`,
    },
  ];
}

/** C-03 : des fichiers et des fonctions courts. F-07 : aucun texte en dur dans un écran. */
function codeDuJeu(fichiers) {
  const ecarts = [];
  for (const { chemin, texte } of fichiers.filter((f) => estCodeDuJeu(f.chemin))) {
    const mesure = mesurer(chemin, texte);
    const plafond = estTest(chemin) ? PLAFONDS.fichierDeTest : PLAFONDS.fichier;
    ecarts.push(
      ...depassement(
        "C-03/fichier",
        chemin,
        1,
        "lignes de code du fichier",
        mesure.lignes,
        plafond,
      ),
    );
    if (estTest(chemin)) continue;
    for (const f of mesure.fonctions) {
      const max = estComposant(chemin, f.nom) ? PLAFONDS.composant : PLAFONDS.fonction;
      const nom = `« ${f.nom} »`;
      ecarts.push(
        ...depassement("C-03/fonction", chemin, f.ligne, `lignes de ${nom}`, f.lignes, max),
        ...depassement(
          "C-03/chemins",
          chemin,
          f.ligne,
          `chemins de ${nom}`,
          f.chemins,
          PLAFONDS.chemins,
        ),
        ...depassement(
          "C-03/profondeur",
          chemin,
          f.ligne,
          `imbrication de ${nom}`,
          f.profondeur,
          PLAFONDS.profondeur,
        ),
        ...depassement(
          "C-03/parametres",
          chemin,
          f.ligne,
          `paramètres de ${nom}`,
          f.parametres,
          PLAFONDS.parametres,
        ),
      );
    }
    for (const t of mesure.textes) {
      ecarts.push({
        regle: "F-07/texte",
        fichier: chemin,
        ligne: t.ligne,
        message: `texte écrit en dur : « ${t.texte} »`,
      });
    }
  }
  return ecarts;
}

/** B-04 : la fonction Supabase ne contient aucune logique. */
function fonctionServeur(fichiers) {
  return fichiers
    .filter((f) => /^supabase\/functions\/.*\.ts$/.test(f.chemin))
    .flatMap(({ chemin, texte }) =>
      depassement(
        "B-04/taille",
        chemin,
        1,
        "lignes de code de la fonction Supabase",
        mesurer(chemin, texte).lignes,
        PLAFONDS.fonctionServeur,
      ),
    );
}

const sansCommentairesCss = (texte) =>
  texte.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " "));

const COULEUR = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/;
const POLICE_EN_DUR = /font-family\s*:(?!\s*(?:var\(|inherit|unset|initial))/;

/** F-08 : les jetons de design, et rien d'autre. F-09 : des feuilles de style rangées. */
function feuillesDeStyle(fichiers) {
  const ecarts = [];
  for (const { chemin, texte } of fichiers.filter((f) => estFeuilleDeStyle(f.chemin))) {
    const lignes = sansCommentairesCss(texte).split("\n");
    const pleines = lignes.filter((ligne) => ligne.trim() !== "").length;
    ecarts.push(
      ...depassement(
        "F-09/taille",
        chemin,
        1,
        "lignes de la feuille de style",
        pleines,
        PLAFONDS.feuilleDeStyle,
      ),
    );
    const estJetons = chemin.endsWith("/theme/tokens.css");
    // La seule feuille qui a droit à `!important` : celle qui coupe toutes les animations.
    const estMouvement = chemin.endsWith("/theme/motion.css");
    lignes.forEach((ligne, index) => {
      const numero = index + 1;
      if (/!important/.test(ligne) && !estMouvement) {
        ecarts.push({
          regle: "F-09/important",
          fichier: chemin,
          ligne: numero,
          message: "`!important`",
        });
      }
      if (estJetons) return;
      if (COULEUR.test(ligne)) {
        ecarts.push({
          regle: "F-08/couleur",
          fichier: chemin,
          ligne: numero,
          message: `couleur écrite en dur : ${ligne.trim().slice(0, 60)}`,
        });
      }
      if (POLICE_EN_DUR.test(ligne)) {
        ecarts.push({
          regle: "F-08/police",
          fichier: chemin,
          ligne: numero,
          message: `police écrite en dur : ${ligne.trim().slice(0, 60)}`,
        });
      }
    });
  }
  return ecarts;
}

/** Coupe du SQL en instructions, sans les corps de fonction ni les commentaires. */
function instructionsSql(texte) {
  const sansCorps = texte.replace(/\$([a-z_]*)\$[\s\S]*?\$\1\$/g, " $corps$ ");
  const sansCommentaires = sansCorps.replace(/--[^\n]*/g, " ");
  return sansCommentaires
    .split(";")
    .map((instruction) => instruction.replace(/\s+/g, " ").trim().toLowerCase())
    .filter((instruction) => instruction !== "");
}

const nomsPublics = (texte) => [...texte.matchAll(/public\.([a-z0-9_]+)/g)].map((m) => m[1]);

/**
 * B-09 : chaque table a ses règles d'accès. B-10 : des fonctions de base fermées.
 * On lit toutes les migrations dans l'ordre : ce qui compte est l'état final de la base.
 */
function accesDeLaBase(migrations) {
  const tables = new Map();
  const fonctions = new Map();
  for (const { chemin, texte } of [...migrations].sort((a, b) =>
    a.chemin.localeCompare(b.chemin),
  )) {
    for (const instruction of instructionsSql(texte)) {
      const table = /^create table (?:if not exists )?public\.([a-z0-9_]+)/.exec(instruction);
      const fonction = /^create (?:or replace )?function public\.([a-z0-9_]+)/.exec(instruction);
      if (table) {
        tables.set(table[1], { chemin, protegee: false });
      } else if (
        /^alter table (?:only )?public\.[a-z0-9_]+ enable row level security/.test(instruction)
      ) {
        const cible = tables.get(nomsPublics(instruction)[0]);
        if (cible) cible.protegee = true;
      } else if (/^drop table/.test(instruction)) {
        nomsPublics(instruction).forEach((nom) => tables.delete(nom));
      } else if (fonction) {
        const avant = fonctions.get(fonction[1]);
        const privilegiee = instruction.includes("security definer");
        fonctions.set(fonction[1], {
          chemin,
          cheminFige: !privilegiee || /set search_path\s*(?:=|to)\s*''/.test(instruction),
          fermee: avant?.fermee ?? false,
        });
      } else if (/^drop function/.test(instruction)) {
        nomsPublics(instruction).forEach((nom) => fonctions.delete(nom));
      } else if (/^revoke .* on function /.test(instruction)) {
        const [cibles, roles = ""] = instruction.split(" from ");
        const aTous = ["public", "anon", "authenticated"].every((role) =>
          new RegExp(`\\b${role}\\b`).test(roles),
        );
        if (!aTous) continue;
        for (const nom of nomsPublics(cibles)) {
          const cible = fonctions.get(nom);
          if (cible) cible.fermee = true;
        }
      }
    }
  }
  const ecarts = [];
  for (const [nom, table] of tables) {
    if (table.protegee) continue;
    ecarts.push({
      regle: "B-09/rls",
      fichier: table.chemin,
      message: `la table public.${nom} n'a pas ses règles d'accès activées (enable row level security)`,
    });
  }
  for (const [nom, fonction] of fonctions) {
    if (!fonction.cheminFige) {
      ecarts.push({
        regle: "B-10/search_path",
        fichier: fonction.chemin,
        message: `la fonction public.${nom} est « security definer » sans « set search_path = '' »`,
      });
    }
    if (!fonction.fermee) {
      ecarts.push({
        regle: "B-10/droits",
        fichier: fonction.chemin,
        message: `la fonction public.${nom} n'est pas retirée à public, anon et authenticated (revoke)`,
      });
    }
  }
  return ecarts;
}

const NOM_DE_MIGRATION = /^supabase\/migrations\/(\d{14})_[a-z0-9_]+\.sql$/;

/**
 * B-11 : des migrations en avant, jamais retouchées.
 * `avant` : les chemins des migrations déjà sur `main`. `changements` : ce qui a bougé depuis.
 */
function migrations(avant, changements) {
  const ecarts = [];
  const dernier = avant
    .map((chemin) => NOM_DE_MIGRATION.exec(chemin)?.[1] ?? "")
    .reduce((max, date) => (date > max ? date : max), "");
  for (const { etat, chemin } of changements.filter((c) =>
    c.chemin.startsWith("supabase/migrations/"),
  )) {
    if (etat !== "A") {
      ecarts.push({
        regle: "B-11",
        fichier: chemin,
        message:
          "une migration déjà sur main ne se modifie pas et ne se supprime pas : écris-en une nouvelle",
      });
      continue;
    }
    const date = NOM_DE_MIGRATION.exec(chemin)?.[1];
    if (date === undefined) {
      ecarts.push({
        regle: "B-11",
        fichier: chemin,
        message: "nom attendu : AAAAMMJJHHMMSS_nom_en_minuscules.sql",
      });
    } else if (date <= dernier) {
      ecarts.push({
        regle: "B-11",
        fichier: chemin,
        message: `sa date doit être postérieure à la dernière migration de main (${dernier})`,
      });
    }
  }
  return ecarts;
}

const estTexteLisible = (chemin) =>
  !/\.(png|jpe?g|webp|webm|mp4|woff2?|ico|gif|pdf|zip)$/i.test(chemin) &&
  chemin !== "pnpm-lock.yaml";

const SECRETS = [
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, "clé privée"],
  [/\beyJ[A-Za-z0-9_-]{15,}\.eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{10,}/, "jeton signé (JWT)"],
  [/\bsb_secret_[A-Za-z0-9_-]{10,}/, "clé de service Supabase"],
  [/\bsbp_[A-Za-z0-9]{20,}/, "jeton d'accès Supabase"],
  [/\b(?:ghp|gho|ghs|github_pat)_[A-Za-z0-9_]{20,}/, "jeton GitHub"],
  [/\bsk_(?:live|test)_[A-Za-z0-9]{16,}/, "clé de paiement"],
  [/\bsk-ant-[A-Za-z0-9_-]{20,}/, "clé Anthropic"],
  [/\bAKIA[0-9A-Z]{16}\b/, "clé AWS"],
  [
    /postgres(?:ql)?:\/\/[^:\s/]+:[^@\s]{6,}@(?!127\.0\.0\.1|localhost)/,
    "adresse de base avec mot de passe",
  ],
];
const CLE_PUBLIQUE = /\bsb_publishable_[A-Za-z0-9_-]{10,}/;
const SEUL_FICHIER_A_CLE_PUBLIQUE = "packages/client/src/game/config.ts";

/** C-08 : aucun secret dans le dépôt. */
function secrets(fichiers) {
  const ecarts = [];
  for (const { chemin, texte } of fichiers.filter((f) => estTexteLisible(f.chemin))) {
    texte.split("\n").forEach((ligne, index) => {
      for (const [motif, quoi] of SECRETS) {
        if (motif.test(ligne)) {
          ecarts.push({
            regle: "C-08",
            fichier: chemin,
            ligne: index + 1,
            message: `${quoi} dans le dépôt`,
          });
        }
      }
      if (CLE_PUBLIQUE.test(ligne) && chemin !== SEUL_FICHIER_A_CLE_PUBLIQUE) {
        ecarts.push({
          regle: "C-08",
          fichier: chemin,
          ligne: index + 1,
          message: `la clé publique du projet n'a sa place que dans ${SEUL_FICHIER_A_CLE_PUBLIQUE}`,
        });
      }
    });
  }
  return ecarts;
}

const estCode = (chemin) => /\.(ts|tsx|js|cjs|mjs)$/.test(chemin);
/** Les fichiers qui décrivent ces interdits ont le droit de les nommer. */
const DECRIT_LES_INTERDITS = /^scripts\/regles\//;

// Les motifs sont assemblés par morceaux pour que ce fichier ne se signale pas lui-même.
const AFFAIBLISSEMENTS = [
  [new RegExp("eslint-" + "disable"), "C-02", "règle de lint désactivée"],
  [new RegExp("@ts-" + "(?:ignore|expect-error|nocheck)"), "C-01", "contrôle de types désactivé"],
  [
    new RegExp("\\b(?:it|test|describe|bench)\\.(?:skip|only|todo|fails)\\b"),
    "C-02",
    "test ignoré ou isolé",
  ],
  [new RegExp("\\b(?:xit|xtest|xdescribe|fit|fdescribe)\\("), "C-02", "test ignoré ou isolé"],
  [new RegExp("(?:istanbul|c8|v8) " + "ignore"), "C-02", "code retiré de la couverture"],
  [
    new RegExp("\\b(?:TO" + "DO|FIX" + "ME|HA" + "CK|X" + "XX)\\b"),
    "C-04",
    "« à faire plus tard » laissé dans le code",
  ],
];

/** C-01, C-02, C-04 : aucun contrôle affaibli, rien de remis à plus tard dans le code. */
function controlesAffaiblis(fichiers) {
  const ecarts = [];
  for (const { chemin, texte } of fichiers) {
    if (!estCode(chemin) || DECRIT_LES_INTERDITS.test(chemin)) continue;
    texte.split("\n").forEach((ligne, index) => {
      for (const [motif, regle, quoi] of AFFAIBLISSEMENTS) {
        if (motif.test(ligne))
          ecarts.push({ regle, fichier: chemin, ligne: index + 1, message: quoi });
      }
    });
  }
  return ecarts;
}

const estNouvelAdr = (c) => c.etat === "A" && /^docs\/adr\/\d{4}-[a-z0-9-]+\.md$/.test(c.chemin);

function dependancesDe(texte) {
  if (texte === null) return "{}";
  const paquet = JSON.parse(texte);
  const champs = ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies"];
  return JSON.stringify(champs.map((champ) => Object.entries(paquet[champ] ?? {}).sort()));
}

/**
 * C-07 : aucune dépendance sans décision.
 * `paquets` : pour chaque `package.json` modifié, son texte avant (ou `null`) et après.
 */
function dependances(paquets, changements) {
  if (changements.some(estNouvelAdr)) return [];
  const ecarts = [];
  for (const { chemin, avant, apres } of paquets) {
    if (dependancesDe(avant) !== dependancesDe(apres)) {
      ecarts.push({
        regle: "C-07",
        fichier: chemin,
        message:
          "les dépendances changent : il faut un ADR nouveau (docs/adr) dans le même changement",
      });
    }
    // Les commandes de la racine lancent les contrôles : les changer, c'est toucher à la barrière.
    if (chemin === "package.json" && commandesDe(avant) !== commandesDe(apres)) {
      ecarts.push({
        regle: "C-02",
        fichier: chemin,
        message:
          "les commandes changent : il faut un ADR nouveau (docs/adr) dans le même changement",
      });
    }
  }
  return ecarts;
}

function commandesDe(texte) {
  if (texte === null) return "{}";
  return JSON.stringify(Object.entries(JSON.parse(texte).scripts ?? {}).sort());
}

/** Les fichiers qui font la barrière : y toucher, c'est changer une règle. */
const GARDE_FOUS = [
  /^docs\/regles\/[^/]+\.md$/,
  /^scripts\/regles\//,
  /^eslint\.config\.js$/,
  /^\.dependency-cruiser\.cjs$/,
  /^vitest\.config\.ts$/,
  /^tsconfig(\.base)?\.json$/,
  /^lefthook\.yml$/,
  /^commitlint\.config\.js$/,
  /^\.github\/workflows\//,
];

/** C-02 : changer une règle ou son contrôle demande une décision écrite. */
function gardeFous(changements) {
  if (changements.some(estNouvelAdr)) return [];
  return changements
    .filter(({ chemin }) => GARDE_FOUS.some((motif) => motif.test(chemin)))
    .map(({ chemin }) => ({
      regle: "C-02",
      fichier: chemin,
      message:
        "ce fichier fait partie de la barrière : le modifier demande un ADR nouveau dans le même changement",
    }));
}

/** Additionne les écarts par règle et par fichier : la forme du registre de dette. */
function compter(ecarts) {
  const total = {};
  for (const { regle, fichier, poids = 1 } of ecarts) {
    total[regle] ??= {};
    total[regle][fichier] = (total[regle][fichier] ?? 0) + poids;
  }
  return total;
}

const trier = (objet) =>
  Object.fromEntries(Object.entries(objet).sort(([a], [b]) => a.localeCompare(b)));

/** Le registre tel qu'on l'écrit : trié, pour qu'un changement se lise ligne à ligne. */
function ranger(total) {
  return trier(
    Object.fromEntries(
      Object.entries(total).map(([regle, parFichier]) => [regle, trier(parFichier)]),
    ),
  );
}

/**
 * Compare ce qu'on mesure au registre de dette.
 * - plus que le registre : un écart nouveau, refusé ;
 * - moins que le registre : la dette a baissé, le registre doit le dire (`pnpm dette`).
 */
function comparerAuRegistre(ecarts, registre) {
  const mesure = compter(ecarts);
  const nouveaux = [];
  const aRetirer = [];
  for (const ecart of ecarts) {
    const permis = registre[ecart.regle]?.[ecart.fichier] ?? 0;
    if (mesure[ecart.regle][ecart.fichier] > permis) nouveaux.push({ ...ecart, permis });
  }
  for (const [regle, parFichier] of Object.entries(registre)) {
    for (const [fichier, permis] of Object.entries(parFichier)) {
      const reel = mesure[regle]?.[fichier] ?? 0;
      if (reel < permis) aRetirer.push({ regle, fichier, permis, reel });
    }
  }
  return { mesure, nouveaux, aRetirer };
}

/**
 * C-02 : la dette ne peut que baisser. Compare deux versions d'un registre
 * ({ règle: { fichier: nombre } }) : rien de nouveau, rien qui monte.
 */
function detteQuiBaisse(avant, apres, fichier) {
  const ecarts = [];
  for (const [regle, parFichier] of Object.entries(apres)) {
    for (const [cible, nombre] of Object.entries(parFichier)) {
      const permis = avant[regle]?.[cible];
      if (permis === undefined) {
        ecarts.push({ regle: "C-02", fichier, message: `dette ajoutée : ${regle} pour ${cible}` });
      } else if (nombre > permis) {
        ecarts.push({
          regle: "C-02",
          fichier,
          message: `dette augmentée : ${regle} pour ${cible} (${String(permis)} → ${String(nombre)})`,
        });
      }
    }
  }
  return ecarts;
}

/** Le registre d'ESLint ({ fichier: { règle: { count } } }) dans la forme du nôtre. */
function registreEslint(texte) {
  const total = {};
  for (const [fichier, regles] of Object.entries(JSON.parse(texte))) {
    for (const [regle, { count }] of Object.entries(regles)) {
      total[regle] ??= {};
      total[regle][fichier] = count;
    }
  }
  return total;
}

module.exports = {
  PLAFONDS,
  accesDeLaBase,
  codeDuJeu,
  comparerAuRegistre,
  compter,
  controlesAffaiblis,
  dependances,
  detteQuiBaisse,
  feuillesDeStyle,
  fonctionServeur,
  gardeFous,
  migrations,
  ranger,
  registreEslint,
  secrets,
};
