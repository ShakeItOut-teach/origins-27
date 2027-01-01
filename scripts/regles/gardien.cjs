// `pnpm gardien` : le verdict du gardien (docs/regles, règle C-14).
//
//   pnpm gardien              ce qu'il y a à relire, et si un verdict existe déjà
//   pnpm gardien bon "…"      relance tous les contrôles puis inscrit le verdict BON À SORTIR
//   pnpm gardien reporte <v>  garde le verdict <v> pour la même branche remise à jour sur main,
//                             si chacun de ses fichiers est celui qui a été relu et si main n'a
//                             touché à aucun d'eux (ADR 0119) ; relance tous les contrôles d'abord
//   pnpm gardien depuis <c>   les fichiers changés depuis le commit <c> relu en entier (ADR 0126)
//   pnpm gardien sensible     oui ou non, et lesquels : ce qui demande une relecture en atelier
//   pnpm gardien verifie      dit si le commit courant porte un verdict valable, ou s'il n'a changé
//                             que des documents depuis le dernier verdict (CI, ADR 0127)
//   pnpm gardien avant-push   refuse un push vers main sans verdict (crochet Git), sauf pour des
//                             documents seuls depuis le dernier verdict (ADR 0127)
//
// Le verdict est un commit vide, au titre fixé, qui nomme l'arbre relu (`Arbre-relu: <empreinte>`)
// et la base de main sur laquelle il a été relu (`Base-relue: <commit>`).
// L'empreinte change dès qu'un seul octet change : un verdict ne vaut que pour ce qui a été relu.
// Ce fichier n'utilise que Node et Git : la CI le lance sans rien installer.
const { execFileSync, spawnSync } = require("node:child_process");
const fs = require("node:fs");
const { examiner, expliquer } = require("./atelier.cjs");
const { modeDe } = require("./mode.cjs");

const TITRE = "chore(gardien): bon à sortir";
const MARQUE = /^Arbre-relu: ([0-9a-f]{40,64})$/m;
const BASE = /^Base-relue: ([0-9a-f]{40,64})$/m;
const LARGEUR = 96;

function git(args, dossier = undefined) {
  return execFileSync("git", args, {
    cwd: dossier,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

/** Comme `git`, pour une question dont la réponse peut être « non » : renvoie alors `null`. */
function demander(args) {
  const reponse = spawnSync("git", args, { encoding: "utf8" });
  return reponse.status === 0 ? reponse.stdout.trim() : null;
}

const arbreDe = (commit) => git(["rev-parse", `${commit}^{tree}`]);
const messageDe = (commit) => git(["log", "-1", "--format=%B", commit]);
const parentsDe = (commit) => git(["log", "-1", "--format=%P", commit]).split(" ").filter(Boolean);

/**
 * Un message porte-t-il un verdict pour cet arbre ? Le titre est celui du gardien, et l'empreinte
 * nommée est exactement celle de l'arbre.
 */
function messageVaut(message, arbre) {
  return message.split("\n")[0] === TITRE && MARQUE.exec(message)?.[1] === arbre;
}

/**
 * Un commit est-il un verdict ? Il en a le message, et il est vide : il ne change rien à ce que
 * contenait le commit d'avant. Du code glissé dans le commit de verdict ne serait pas relu.
 */
function estUnVerdict(commit) {
  const parents = parentsDe(commit);
  if (parents.length !== 1) return false;
  const arbre = arbreDe(commit);
  return arbre === arbreDe(parents[0]) && messageVaut(messageDe(commit), arbre);
}

/**
 * Un commit est couvert s'il est lui-même un verdict, ou s'il fusionne — sans rien y changer —
 * une branche dont le dernier commit est un verdict. Une fusion qui mélange du code relu avec
 * autre chose, ou une fusion écrasée en un seul commit, ne l'est pas.
 */
function aUnVerdict(commit) {
  if (estUnVerdict(commit)) return true;
  const arbre = arbreDe(commit);
  return parentsDe(commit).some((parent) => arbreDe(parent) === arbre && estUnVerdict(parent));
}

function dire(lignes) {
  console.log(lignes.join("\n"));
}

function refuser(lignes) {
  console.error(lignes.join("\n"));
  process.exit(1);
}

const examenDe = (commit) => examiner(commit, { git, nomsDes, estUnVerdict, titre: TITRE });

/** Ce que `pnpm gardien` dit du verdict d'un commit. */
function verdictDe(commit) {
  if (aUnVerdict(commit)) return "BON À SORTIR";
  if (modeDe(commit) === "atelier") {
    return examenDe(commit).libre ? "pas besoin — rien de sensible" : "à demander — du sensible";
  }
  if (documentsSeuls(commit)) {
    return "pas besoin — seuls des documents ont changé depuis le dernier verdict (ADR 0127)";
  }
  return "aucun — ce changement ne peut pas sortir";
}

function etat() {
  const base = demander(["merge-base", "HEAD", "origin/main"]);
  const fichiers = base === null ? "" : git(["diff", "--stat", `${base}..HEAD`]);
  dire([
    `Branche : ${git(["rev-parse", "--abbrev-ref", "HEAD"])}`,
    `Arbre   : ${arbreDe("HEAD")}`,
    `Mode    : ${modeDe("HEAD")}`,
    `Verdict : ${verdictDe("HEAD")}`,
    "",
    "À relire en entier (git diff origin/main...HEAD) :",
    fichiers === "" ? "  rien de nouveau par rapport à main" : fichiers,
  ]);
}

/** Coupe une phrase en lignes courtes : le format des commits limite leur longueur. */
function replier(texte) {
  const lignes = [];
  let ligne = "";
  for (const mot of texte.split(/\s+/).filter(Boolean)) {
    if (ligne !== "" && ligne.length + mot.length + 1 > LARGEUR) {
      lignes.push(ligne);
      ligne = mot;
    } else {
      ligne = ligne === "" ? mot : `${ligne} ${mot}`;
    }
  }
  return [...lignes, ligne].join("\n");
}

/**
 * Ce qui doit être vrai avant d'inscrire un verdict. Chaque refus dit quoi faire. Renvoie la base
 * et la tête (HEAD) notées avant les contrôles : le verdict ne portera que sur cette tête.
 */
function preparer(resume) {
  if (resume.trim().length < 20) {
    refuser(['Dis en une phrase ce qui a été relu : pnpm gardien bon "…".']);
  }
  if (git(["status", "--porcelain"]) !== "") {
    refuser([
      "Le dossier contient des changements non enregistrés : le verdict porte sur un commit.",
    ]);
  }
  if (demander(["fetch", "--quiet", "origin", "main"]) === null) {
    refuser(["Impossible de joindre le dépôt : on ne peut pas savoir si la branche est à jour."]);
  }
  // La base est notée tout de suite et sert à tout le reste : `origin/main` est partagé par tous
  // les dossiers du poste, et une autre session peut le déplacer pendant les minutes de `pnpm check`.
  const base = git(["rev-parse", "origin/main"]);
  if (demander(["merge-base", "--is-ancestor", base, "HEAD"]) === null) {
    refuser([
      "La branche n'est pas à jour avec main : mets-la à jour, puis relis ce qui a changé.",
    ]);
  }
  if (arbreDe("HEAD") === arbreDe(base)) {
    refuser(["Rien à relire : la branche a le même contenu que main."]);
  }
  return { base, tete: git(["rev-parse", "HEAD"]) };
}

function rejouerLesControles() {
  if (modeDe("HEAD") === "atelier") return;
  const controles = spawnSync("pnpm", ["check"], { stdio: "inherit", shell: true });
  if (controles.status !== 0) {
    refuser(["", "REFUSÉ : `pnpm check` échoue. Aucun verdict n'est inscrit."]);
  }
  if (git(["status", "--porcelain"]) !== "") {
    refuser(["Les contrôles ont modifié des fichiers : rien n'est inscrit. Regarde `git status`."]);
  }
}

function bon(resume) {
  const { base, tete } = preparer(resume);
  if (aUnVerdict("HEAD")) {
    dire(["Ce changement porte déjà son verdict."]);
    return;
  }
  if (modeDe("HEAD") === "atelier" && examenDe("HEAD").libre) {
    dire(["Rien de sensible à relire : ce changement part sans verdict."]);
    return;
  }
  rejouerLesControles();
  inscrire(resume, base, tete);
  dire(["", `BON À SORTIR — verdict inscrit pour l'arbre ${arbreDe("HEAD")}.`]);
}

/** Pourquoi `base` ne peut pas être la base de `tete`, ou `null` si elle l'est. */
function baseFausse(base, tete, dossier = undefined) {
  const reponse = spawnSync("git", ["merge-base", "--is-ancestor", base, tete], {
    cwd: dossier,
    encoding: "utf8",
  });
  if (reponse.status === 0) return null;
  return `${base} n'est pas un ancêtre de ${tete} : ce n'est pas la base de cette branche.`;
}

/**
 * Le commit de verdict. Il nomme l'arbre relu (`Arbre-relu`) et le commit de main sur lequel la
 * branche repose (`Base-relue`) : la base dit ce qui n'était pas à relire, et `reporte` s'en sert.
 * La base est celle que `preparer` a notée avant les contrôles, et elle doit être un ancêtre de la
 * branche : un verdict ne ment jamais sur ce qui n'était pas à relire. La tête aussi est celle
 * d'avant les contrôles : un commit fait pendant qu'ils tournent n'a été ni relu ni contrôlé.
 */
function inscrire(resume, base, tete) {
  if (git(["rev-parse", "HEAD"]) !== tete) {
    refuser([
      "HEAD a changé pendant les contrôles : ce commit n'a pas été contrôlé. Rien n'est inscrit.",
    ]);
  }
  const fausse = baseFausse(base, "HEAD");
  if (fausse !== null) refuser([fausse, "Rien n'est inscrit."]);
  const arbre = arbreDe("HEAD");
  execFileSync(
    "git",
    [
      "commit",
      "--allow-empty",
      "-m",
      TITRE,
      "-m",
      replier(resume),
      "-m",
      `Arbre-relu: ${arbre}\nBase-relue: ${base}\nMode-relu: ${modeDe("HEAD")}`,
    ],
    { stdio: "inherit" },
  );
}

/**
 * Peut-on garder un verdict pour une branche remise à jour sur main (ADR 0119) ? Seulement si
 * chaque fichier du changement est, octet pour octet, celui que le gardien a relu, et si la
 * branche ne change rien d'autre. On compare les fichiers eux-mêmes, jamais des diffs. Renvoie
 * les raisons de refuser ; une liste vide permet de garder.
 *
 * - `baseRelue` : la base inscrite dans le verdict (`null` s'il n'en a pas), `baseDansMain` : elle
 *   est un ancêtre de main et du verdict ;
 * - `fichiersRelus` : ce que changeait la branche relue (base relue → verdict) ;
 * - `fichiersAujourdhui` : ce que change la branche aujourd'hui (main → tête) ;
 * - `fichiersDifferents` : ceux des fichiers relus dont le contenu diffère entre le verdict et la tête ;
 * - `fichiersBougesSurMain` : ce que main a changé depuis la base relue.
 */
function raisonsDeRelire({
  baseRelue,
  baseDansMain,
  fichiersRelus,
  fichiersAujourdhui,
  fichiersDifferents,
  fichiersBougesSurMain,
}) {
  if (baseRelue === null) {
    return ["Ce verdict ne nomme pas sa base (`Base-relue`) : on ne sait pas ce qui a été relu."];
  }
  if (!baseDansMain) {
    return ["La base de ce verdict n'est plus dans main : on ne sait plus ce qui a été relu."];
  }
  const raisons = [];
  const relus = [...new Set(fichiersRelus)].sort();
  const aujourdhui = [...new Set(fichiersAujourdhui)].sort();
  if (relus.join("\n") !== aujourdhui.join("\n")) {
    raisons.push("La branche ne change plus les mêmes fichiers que ceux qui ont été relus.");
  }
  if (fichiersDifferents.length > 0) {
    raisons.push(
      `Ces fichiers ne sont plus ceux qui ont été relus : ${fichiersDifferents.join(", ")}.`,
    );
  }
  const bouges = new Set(fichiersBougesSurMain);
  const communs = relus.filter((fichier) => bouges.has(fichier));
  if (communs.length > 0) {
    raisons.push(
      `Main a changé des fichiers que ce changement touche aussi : ${communs.join(", ")}.`,
    );
  }
  return raisons;
}

/**
 * Les fichiers qui diffèrent entre deux commits, sur tout l'arbre. Lus avec `-z` : un nom arrive
 * tel quel, sans guillemets ni encodage, même avec un accent ou un `*`. Aucun chemin n'est passé
 * à Git en filtre : un nom ne peut pas être lu comme un motif.
 */
function nomsDes(de, a, dossier = undefined) {
  const sortie = execFileSync(
    "git",
    ["diff", "--name-only", "-z", "--no-renames", "--no-textconv", "--no-ext-diff", de, a],
    {
      cwd: dossier,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  return sortie.split("\0").filter((nom) => nom !== "");
}

/** Ceux de `fichiers` dont le contenu diffère entre deux commits, sans filtre ni conversion. */
function differents(de, a, fichiers, dossier = undefined) {
  const changes = new Set(nomsDes(de, a, dossier));
  return fichiers.filter((fichier) => changes.has(fichier));
}

/** `pnpm gardien reporte <ancien>` : voir l'en-tête et l'ADR 0119. */
function reporter(ancien) {
  if (ancien === undefined || demander(["rev-parse", "--verify", `${ancien}^{commit}`]) === null) {
    refuser(["Nomme le commit du verdict à garder : pnpm gardien reporte <commit>."]);
  }
  if (!estUnVerdict(ancien)) {
    refuser([`${ancien} n'est pas un verdict du gardien : rien à garder.`]);
  }
  const { base, tete } = preparer("verdict reporté d'une relecture précédente");
  if (aUnVerdict("HEAD")) {
    dire(["Ce changement porte déjà son verdict."]);
    return;
  }
  const baseRelue = BASE.exec(messageDe(ancien))?.[1] ?? null;
  const baseDansMain =
    baseRelue !== null &&
    demander(["merge-base", "--is-ancestor", baseRelue, base]) !== null &&
    demander(["merge-base", "--is-ancestor", baseRelue, ancien]) !== null;
  const fichiersRelus = baseDansMain ? nomsDes(baseRelue, ancien) : [];
  const raisons = raisonsDeRelire({
    baseRelue,
    baseDansMain,
    fichiersRelus,
    fichiersAujourdhui: nomsDes(base, "HEAD"),
    fichiersDifferents: differents(ancien, "HEAD", fichiersRelus),
    fichiersBougesSurMain: baseDansMain ? nomsDes(baseRelue, base) : [],
  });
  if (raisons.length > 0) {
    refuser([
      ...raisons,
      "Le verdict ne se garde pas : le gardien doit relire (pnpm gardien bon).",
    ]);
  }
  rejouerLesControles();
  const court = git(["rev-parse", "--short", ancien]);
  const resume = `Verdict reporté de ${court} (ADR 0119) : les mêmes fichiers, octet pour octet, sur une base où main n'a touché à aucun d'eux. Relecture d'origine : ${messageDe(ancien).split("\n\n")[1] ?? ""}`;
  inscrire(resume, base, tete);
  dire(["", `BON À SORTIR — verdict de ${court} gardé pour l'arbre ${arbreDe("HEAD")}.`]);
}

/**
 * Les fichiers changés depuis un commit relu en entier (ADR 0126 ; la revue ne s'en sert plus,
 * ADR 0154), à partir des fichiers du changement relu (`alors`), de ceux d'aujourd'hui
 * (`aujourdhui`), de ceux dont le contenu a changé depuis la relecture (`changes`) et de ceux que
 * main a changés entre-temps (`surMain`) :
 * - `aRelire` : nouveaux dans le changement, ou au contenu différent de celui relu ;
 * - `croises` : inchangés, mais main les a changés entre-temps (leurs effets croisés) ;
 * - `sortis` : relus, mais plus dans le changement (un test retiré, un fichier rendu à main).
 */
function aRelireDepuis({ alors, aujourdhui, changes, surMain }) {
  const avant = new Set(alors);
  const maintenant = new Set(aujourdhui);
  const differe = new Set(changes);
  const bouge = new Set(surMain);
  const aRelire = aujourdhui.filter((nom) => !avant.has(nom) || differe.has(nom));
  const croises = aujourdhui.filter((nom) => bouge.has(nom) && !aRelire.includes(nom));
  const sortis = alors.filter((nom) => !maintenant.has(nom));
  return { aRelire, croises, sortis };
}

/** Les listes de fichiers de `aRelireDepuis`, lues dans Git. `main` est la base d'aujourd'hui. */
function fichiersDepuis(relu, tete, main, dossier = undefined) {
  const base = git(["merge-base", tete, main], dossier);
  const baseRelue = git(["merge-base", relu, main], dossier);
  return aRelireDepuis({
    alors: nomsDes(baseRelue, relu, dossier),
    aujourdhui: nomsDes(base, tete, dossier),
    changes: nomsDes(relu, tete, dossier),
    surMain: nomsDes(baseRelue, base, dossier),
  });
}

/** `pnpm gardien depuis <relu>` : voir l'en-tête et l'ADR 0126. */
function depuis(relu) {
  if (relu === undefined || demander(["rev-parse", "--verify", `${relu}^{commit}`]) === null) {
    refuser(["Nomme le commit relu en entier : pnpm gardien depuis <commit>."]);
  }
  const { aRelire, croises, sortis } = fichiersDepuis(relu, "HEAD", "origin/main");
  const liste = (noms) => (noms.length === 0 ? ["  rien"] : noms.map((nom) => `  ${nom}`));
  dire([
    `Relu en entier : ${git(["rev-parse", "--short", relu])}. Le reste du changement est inchangé.`,
    "",
    "À relire : nouveaux, ou changés depuis (git diff <relu> HEAD -- <fichier>) :",
    ...liste(aRelire),
    "",
    "Changés sur main entre-temps et touchés par le changement :",
    ...liste(croises),
    "",
    "Sortis du changement depuis ta relecture (ce qu'ils couvraient l'est-il encore ?) :",
    ...liste(sortis),
  ]);
}

/**
 * Un fichier qu'on peut changer sans relecture du gardien (ADR 0127) : un document sous `docs/`,
 * hors des règles, des décisions et de l'identité, et qui n'est pas une consigne pour les agents
 * (`CLAUDE.md`, `CLAUDE.local.md`, `AGENTS.md`, un dossier `.claude`). Les noms sont comparés
 * sans la casse : Windows ne fait pas la différence entre `docs/REGLES` et `docs/regles`.
 */
function sansGardien(nom) {
  const bas = nom.toLowerCase();
  if (!bas.startsWith("docs/")) return false;
  if (/^docs\/(?:regles|adr|identite)\//.test(bas)) return false;
  const parties = bas.split("/");
  const fichier = parties.at(-1) ?? "";
  const consignes = ["claude.md", "claude.local.md", "agents.md"];
  return !parties.includes(".claude") && !consignes.includes(fichier);
}

/**
 * Le plus proche commit couvert par un verdict, en remontant les premiers parents, ou `null`.
 * `null` aussi si un autre verdict est entré par une fusion après lui : une branche posée sur un
 * ancien verdict, qui fusionne main sans en garder le contenu (`git merge -s ours`), remettrait
 * sinon en ligne une ancienne version du jeu sans relecture.
 */
const PROFONDEUR = 500;
function dernierVerdict(commit, profondeur = PROFONDEUR) {
  const lignee = git(["rev-list", "--first-parent", `--max-count=${profondeur}`, commit]);
  const verdict = lignee.split("\n").find((candidat) => candidat !== "" && aUnVerdict(candidat));
  if (verdict === undefined) return null;
  // Un commit de plus que la borne : au-delà, on ne sait pas tout, et l'on exige le verdict.
  const depuis = git(["rev-list", `--max-count=${profondeur + 1}`, `${verdict}..${commit}`]);
  const autres = depuis.split("\n").filter((candidat) => candidat !== "");
  if (autres.length > profondeur) return null;
  return autres.some((candidat) => aUnVerdict(candidat)) ? null : verdict;
}

/**
 * Depuis le dernier verdict, n'a-t-on changé que des documents ? On compare l'arbre entier au
 * dernier commit relu : un commit sans verdict posé avant, même sur main, est donc compté.
 */
function documentsSeuls(commit, profondeur = PROFONDEUR) {
  const verdict = dernierVerdict(commit, profondeur);
  if (verdict === null) return false;
  const changes = nomsDes(verdict, commit);
  return changes.length > 0 && changes.every(sansGardien);
}

function verifier(commit) {
  if (aUnVerdict(commit)) {
    dire([`Verdict du gardien : BON À SORTIR (${arbreDe(commit)}).`]);
    return;
  }
  if (modeDe(commit) === "atelier") {
    const examen = examenDe(commit);
    if (examen.libre) {
      dire(expliquer(examen));
      return;
    }
    refuser([
      "REFUSÉ : des fichiers sensibles ont changé sans relecture (règle C-14, mode atelier).",
      ...expliquer(examen),
      'Un seul relecteur les lit, une fois, puis : pnpm gardien bon "…" (ADR 0276).',
    ]);
  }
  if (documentsSeuls(commit)) {
    dire([
      "Pas de gardien : depuis le dernier verdict, seuls des documents ont changé (ADR 0127).",
    ]);
    return;
  }
  refuser([
    "REFUSÉ : ce changement n'a pas le verdict du gardien (règle C-14).",
    'La revue `/revue <branche>` doit le relire, puis lancer `pnpm gardien bon "…"` (ADR 0148).',
    "Un verdict ne vaut que pour ce qui a été relu : tout commit ajouté ensuite l'annule.",
    "Seuls des documents (docs/, hors regles, adr, identite et consignes d'agents) changés depuis",
    "le dernier verdict passent sans lui (ADR 0127).",
    "Une fusion se fait par avance rapide ou par un commit de fusion, jamais en écrasant les commits.",
  ]);
}

/**
 * Git donne sur l'entrée une ligne par branche poussée : locale, commit, distante, commit.
 * Si l'entrée ne peut pas être lue, on ne sait pas ce qui part : la panne remonte et le push
 * est refusé.
 */
function avantPush() {
  const entree = fs.readFileSync(0, "utf8");
  for (const ligne of entree.split("\n")) {
    const [, commit, distante] = ligne.trim().split(/\s+/);
    if (distante !== "refs/heads/main" || commit === undefined || /^0+$/.test(commit)) continue;
    verifier(commit);
  }
}

function principal() {
  const [commande, ...reste] = process.argv.slice(2);
  if (commande === undefined) etat();
  else if (commande === "bon") bon(reste.join(" "));
  else if (commande === "reporte") reporter(reste[0]);
  else if (commande === "depuis") depuis(reste[0]);
  else if (commande === "sensible") dire(expliquer(examenDe("HEAD")));
  else if (commande === "verifie") verifier(reste[0] ?? "HEAD");
  else if (commande === "avant-push") avantPush();
  else refuser([`Commande inconnue : ${commande}. Voir l'en-tête de scripts/regles/gardien.cjs.`]);
}

if (require.main === module) principal();

module.exports = {
  TITRE,
  aRelireDepuis,
  baseFausse,
  differents,
  documentsSeuls,
  fichiersDepuis,
  messageVaut,
  raisonsDeRelire,
  replier,
  sansGardien,
};
