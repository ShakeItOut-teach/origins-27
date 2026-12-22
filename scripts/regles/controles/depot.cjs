// Contrôles du dépôt : secrets (C-08), contrôles affaiblis (C-01, C-02, C-04), dépendances
// (C-07), fichiers de la barrière (C-02).

const BINAIRE = /\.(png|jpe?g|webp|gif|ico|webm|mp4|mp3|ogg|wav|woff2?|ttf|otf|pdf|zip|gz)$/i;
/** Le verrou des dépendances est fait d'empreintes : elles ressemblent à des secrets. */
const SANS_SECRET_POSSIBLE = /(^|\/)pnpm-lock\.yaml$/;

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

function secretsDUneLigne(chemin, ligne, numero) {
  const ou = { regle: "C-08", fichier: chemin, ligne: numero };
  const ecarts = SECRETS.filter(([motif]) => motif.test(ligne)).map(([, quoi]) => ({
    ...ou,
    message: `${quoi} dans le dépôt`,
  }));
  if (CLE_PUBLIQUE.test(ligne) && chemin !== SEUL_FICHIER_A_CLE_PUBLIQUE) {
    const message = `la clé publique du projet n'a sa place que dans ${SEUL_FICHIER_A_CLE_PUBLIQUE}`;
    ecarts.push({ ...ou, message });
  }
  return ecarts;
}

/** C-08 : aucun secret dans le dépôt. */
function secrets(fichiers) {
  return fichiers
    .filter((f) => !SANS_SECRET_POSSIBLE.test(f.chemin))
    .flatMap(({ chemin, texte }) =>
      texte.split("\n").flatMap((ligne, index) => secretsDUneLigne(chemin, ligne, index + 1)),
    );
}

const EXTENSIONS_DU_CODE = /\.(ts|tsx|mts|cts|js|jsx|cjs|mjs|css|sql)$/;
const estCode = (chemin) => EXTENSIONS_DU_CODE.test(chemin);
const estTest = (chemin) => /\.test\.[a-z]+$/.test(chemin);
/**
 * Les fichiers qui décrivent ces interdits ont le droit de les nommer : la barrière elle-même,
 * et la configuration du lint, qui cite les mots qu'elle refuse.
 */
const DECRIT_LES_INTERDITS = /^(scripts\/regles\/|eslint\.config\.js$)/;

// Les motifs sont assemblés par morceaux pour que ce fichier ne se signale pas lui-même.
const SAUTS = "skip|only|to" + "do|fails";
const PARTOUT = [
  [new RegExp("eslint-" + "disable"), "C-02", "règle de lint désactivée"],
  [new RegExp("@ts-" + "(?:ignore|expect-error|nocheck)"), "C-01", "contrôle de types désactivé"],
  [new RegExp("prettier-" + "ignore"), "C-02", "mise en forme désactivée"],
  [new RegExp("(?:istanbul|c8|v8) " + "ignore"), "C-02", "code retiré de la couverture"],
  [new RegExp("\\b(?:to" + "do|fix" + "me)\\b", "i"), "C-04", "« à faire » laissé dans le code"],
  [new RegExp("\\b(?:HA" + "CK|X" + "XX)\\b"), "C-04", "« à faire » laissé dans le code"],
  [
    new RegExp(`\\b(?:it|test|describe|bench|suite)(?:\\.\\w+)*\\.(?:${SAUTS})`),
    "C-02",
    "test ignoré ou isolé",
  ],
  [new RegExp("\\b(?:xit|xtest|xdescribe|fit|fdescribe)\\("), "C-02", "test ignoré ou isolé"],
];
/**
 * Dans un fichier de test, toute forme de saut : `.skipIf`, `ctx.skip()`, `it["skip"]`.
 * Les options `{ skip: true }` ou `{ retry: 2 }` d'un test sont refusées par le lint, qui sait
 * les distinguer d'un champ du même nom dans le code testé (eslint.config.js).
 */
const DANS_UN_TEST = [
  [new RegExp(`\\.(?:${SAUTS}|skipIf|runIf)\\b`), "C-02", "test ignoré ou conditionnel"],
  [new RegExp(`\\[\\s*["'\`](?:${SAUTS}|skipIf|runIf)["'\`]\\s*\\]`), "C-02", "test ignoré"],
];

/** C-01, C-02, C-04 : aucun contrôle affaibli, rien de remis à plus tard dans le code. */
function controlesAffaiblis(fichiers) {
  const ecarts = [];
  for (const { chemin, texte } of fichiers) {
    if (!estCode(chemin) || DECRIT_LES_INTERDITS.test(chemin)) continue;
    const motifs = estTest(chemin) ? [...PARTOUT, ...DANS_UN_TEST] : PARTOUT;
    texte.split("\n").forEach((ligne, index) => {
      const trouve = motifs.find(([motif]) => motif.test(ligne));
      if (trouve) {
        ecarts.push({ regle: trouve[1], fichier: chemin, ligne: index + 1, message: trouve[2] });
      }
    });
  }
  return ecarts;
}

const estNouvelAdr = (c) => c.etat === "A" && /^docs\/adr\/\d{4}-[a-z0-9-]+\.md$/.test(c.chemin);

const textesDesAdrsNouveaux = (changements, lire) =>
  changements.filter(estNouvelAdr).map((c) => lire(c.chemin) ?? "");

function fichiersALaBase(fichiers, changements, lireAvant) {
  const etats = new Map(changements.map((c) => [c.chemin, c.etat]));
  return fichiers.flatMap((fichier) => {
    const etat = etats.get(fichier.chemin);
    if (etat === undefined) return [fichier];
    const texte = etat === "A" ? null : lireAvant(fichier.chemin);
    return texte === null ? [] : [{ chemin: fichier.chemin, texte }];
  });
}

/** Un ADR ne couvre un changement que s'il le nomme : un ADR sans rapport n'ouvre rien. */
const nommeDans = (adrs, mot) => adrs.some((texte) => texte.includes(mot));

const pourMotif = (texte) => texte.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const nommeEnEntier = (adrs, nom) => {
  const seule = new RegExp(`(?<![\\w@/.-])${pourMotif(nom)}(?![\\w/-])`);
  return adrs.some((texte) => seule.test(texte));
};

const CHAMPS_DE_DEPENDANCES = [
  "dependencies",
  "devDependencies",
  "peerDependencies",
  "optionalDependencies",
  "overrides",
  "resolutions",
];

/** Toutes les dépendances d'un `package.json` : nom → version, forçages de `pnpm` compris. */
function dependancesDe(texte) {
  if (texte === null) return {};
  const paquet = JSON.parse(texte);
  const toutes = {};
  for (const source of [paquet, paquet.pnpm ?? {}]) {
    for (const champ of CHAMPS_DE_DEPENDANCES) {
      for (const [nom, version] of Object.entries(source[champ] ?? {})) {
        toutes[`${champ}:${nom}`] = { nom, version: JSON.stringify(version) };
      }
    }
  }
  return toutes;
}

/** Les noms des dépendances ajoutées, retirées ou changées entre deux `package.json`. */
function dependancesChangees(avant, apres) {
  const a = dependancesDe(avant);
  const b = dependancesDe(apres);
  const cles = new Set([...Object.keys(a), ...Object.keys(b)]);
  const changees = [...cles].filter((cle) => a[cle]?.version !== b[cle]?.version);
  return [...new Set(changees.map((cle) => (a[cle] ?? b[cle]).nom))];
}

/** Ce qui, dans un `package.json`, règle les contrôles : commandes, outils, réglages glissés là. */
const REGLAGES = [
  "scripts",
  "packageManager",
  "engines",
  "prettier",
  "eslintConfig",
  "commitlint",
  "lint-staged",
];

function reglagesDe(texte) {
  if (texte === null) return "{}";
  const paquet = JSON.parse(texte);
  // Les forçages de version de pnpm sont déjà comptés comme des dépendances (C-07).
  const { overrides: _dejaCompte, ...pnpm } = paquet.pnpm ?? {};
  return JSON.stringify([...REGLAGES.map((champ) => paquet[champ] ?? null), pnpm]);
}

const SANS_ADR = "il faut un ADR nouveau (docs/adr) qui le nomme, dans le même changement";

/**
 * C-07 : aucune dépendance sans décision. C-02 : les commandes lancent les contrôles.
 * `paquets` : chaque `package.json` modifié, avant (ou `null`) et après. `verrouChange` : le
 * verrou des dépendances a bougé. `adrs` : le texte des ADR ajoutés par le changement.
 */
function dependances({ paquets, verrouChange, adrs }) {
  const ecarts = [];
  let toucheAuxDependances = false;
  for (const { chemin, avant, apres } of paquets) {
    const changees = dependancesChangees(avant, apres);
    toucheAuxDependances ||= changees.length > 0;
    for (const nom of changees.filter((n) => !nommeEnEntier(adrs, n))) {
      ecarts.push({
        regle: "C-07",
        fichier: chemin,
        message: `dépendance « ${nom} » : ${SANS_ADR}`,
      });
    }
    if (reglagesDe(avant) !== reglagesDe(apres) && !nommeDans(adrs, "package.json")) {
      const message = `les commandes ou les réglages changent : ${SANS_ADR}`;
      ecarts.push({ regle: "C-02", fichier: chemin, message });
    }
  }
  // Un verrou qui bouge seul, c'est une dépendance qui change de version sans le dire.
  if (verrouChange && !toucheAuxDependances && !nommeDans(adrs, "pnpm-lock.yaml")) {
    const message = `les versions verrouillées changent : ${SANS_ADR}`;
    ecarts.push({ regle: "C-07", fichier: "pnpm-lock.yaml", message });
  }
  return ecarts;
}

const OU_QU_IL_SOIT = "(^|/)";
/**
 * Les fichiers qui font la barrière : y toucher, c'est changer une règle. Un fichier de
 * réglage compte où qu'il soit : placé dans un sous-dossier, il remplacerait celui de la
 * racine. À côté de chaque motif, le nom que l'ADR doit citer (rien : le chemin du fichier).
 */
const GARDE_FOUS = [
  [/^docs\/regles\/[^/]+\.md$/, "docs/regles"],
  [/^scripts\/regles\//, "scripts/regles"],
  [/^\.github\/workflows\//, ".github/workflows"],
  [/^\.claude\/agents\//, ".claude/agents"],
  [/^\.claude\/skills\//, ".claude/skills"],
  [new RegExp(`${OU_QU_IL_SOIT}[jt]sconfig[^/]*\\.json$`), "tsconfig"],
  [new RegExp(`${OU_QU_IL_SOIT}(eslint\\.config\\.[a-z]+|\\.eslintrc[^/]*|\\.eslintignore)$`)],
  [
    new RegExp(
      `${OU_QU_IL_SOIT}(\\.prettierrc[^/]*|prettier\\.config\\.[a-z]+|\\.prettierignore)$`,
    ),
  ],
  [new RegExp(`${OU_QU_IL_SOIT}\\.editorconfig$`)],
  [new RegExp(`${OU_QU_IL_SOIT}vitest\\.(config|workspace)\\.[a-z]+$`)],
  [new RegExp(`${OU_QU_IL_SOIT}\\.dependency-cruiser\\.[a-z]+$`)],
  [new RegExp(`${OU_QU_IL_SOIT}(commitlint\\.config\\.[a-z]+|\\.commitlintrc[^/]*)$`)],
  [new RegExp(`${OU_QU_IL_SOIT}\\.?lefthook[^/]*\\.ya?ml$`)],
  [new RegExp(`${OU_QU_IL_SOIT}(\\.npmrc|\\.nvmrc|pnpm-workspace\\.yaml)$`)],
];

/** C-02 : changer une règle ou son contrôle demande une décision écrite, qui le nomme. */
function gardeFous(changements, adrs) {
  const ecarts = [];
  for (const { chemin } of changements) {
    const garde = GARDE_FOUS.find(([motif]) => motif.test(chemin));
    if (garde === undefined || nommeDans(adrs, garde[1] ?? chemin)) continue;
    const message = `ce fichier fait partie de la barrière : ${SANS_ADR}`;
    ecarts.push({ regle: "C-02", fichier: chemin, message });
  }
  return ecarts;
}

module.exports = {
  BINAIRE,
  EXTENSIONS_DU_CODE,
  controlesAffaiblis,
  dependances,
  estNouvelAdr,
  fichiersALaBase,
  gardeFous,
  nommeEnEntier,
  secrets,
  textesDesAdrsNouveaux,
};
