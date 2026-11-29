// `pnpm gardien` : le verdict du gardien (docs/regles, règle C-14).
//
//   pnpm gardien              ce qu'il y a à relire, et si un verdict existe déjà
//   pnpm gardien bon "…"      relance tous les contrôles puis inscrit le verdict BON À SORTIR
//   pnpm gardien verifie      dit si le commit courant porte un verdict valable (CI)
//   pnpm gardien avant-push   refuse un push vers main sans verdict (crochet Git)
//
// Le verdict est un commit vide qui nomme l'arbre relu (`Arbre-relu: <empreinte>`). L'empreinte
// change dès qu'un seul octet change : un verdict ne vaut que pour ce qui a été relu.
// Ce fichier n'utilise que Node et Git : la CI le lance sans rien installer.
const { execFileSync, spawnSync } = require("node:child_process");

const TITRE = "chore(gardien): bon à sortir";
const MARQUE = /^Arbre-relu: ([0-9a-f]{40,64})$/m;
const LARGEUR = 96;

function git(args) {
  return execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}

function tenter(args) {
  try {
    return git(args);
  } catch {
    return null;
  }
}

const arbreDe = (commit) => git(["rev-parse", `${commit}^{tree}`]);
const messageDe = (commit) => git(["log", "-1", "--format=%B", commit]);
const parentsDe = (commit) => git(["log", "-1", "--format=%P", commit]).split(" ").filter(Boolean);

/**
 * Un commit est couvert si lui-même, ou l'un des commits qu'il fusionne, porte un verdict pour
 * exactement son contenu. Une fusion qui mélange du code relu avec autre chose ne l'est pas.
 */
function aUnVerdict(commit) {
  const arbre = arbreDe(commit);
  return [commit, ...parentsDe(commit)].some(
    (candidat) => MARQUE.exec(messageDe(candidat))?.[1] === arbre,
  );
}

function dire(lignes) {
  console.log(lignes.join("\n"));
}

function refuser(lignes) {
  console.error(lignes.join("\n"));
  process.exit(1);
}

function etat() {
  const base = tenter(["merge-base", "HEAD", "origin/main"]);
  const fichiers = base === null ? "" : git(["diff", "--stat", `${base}..HEAD`]);
  dire([
    `Branche : ${git(["rev-parse", "--abbrev-ref", "HEAD"])}`,
    `Arbre   : ${arbreDe("HEAD")}`,
    `Verdict : ${aUnVerdict("HEAD") ? "BON À SORTIR" : "aucun — ce changement ne peut pas sortir"}`,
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

function bon(resume) {
  if (resume.trim().length < 20) {
    refuser(['Dis en une phrase ce qui a été relu : pnpm gardien bon "…".']);
  }
  if (git(["status", "--porcelain"]) !== "") {
    refuser([
      "Le dossier contient des changements non enregistrés : le verdict porte sur un commit.",
    ]);
  }
  tenter(["fetch", "--quiet", "origin", "main"]);
  if (tenter(["merge-base", "--is-ancestor", "origin/main", "HEAD"]) === null) {
    refuser([
      "La branche n'est pas à jour avec main : mets-la à jour, puis relis ce qui a changé.",
    ]);
  }
  if (arbreDe("HEAD") === arbreDe("origin/main")) {
    refuser(["Rien à relire : la branche a le même contenu que main."]);
  }
  if (aUnVerdict("HEAD")) {
    dire(["Ce changement porte déjà son verdict."]);
    return;
  }
  // Le gardien ne croit personne sur parole : il relance lui-même tous les contrôles.
  const controles = spawnSync("pnpm", ["check"], { stdio: "inherit", shell: true });
  if (controles.status !== 0) {
    refuser(["", "REFUSÉ : `pnpm check` échoue. Aucun verdict n'est inscrit."]);
  }
  const arbre = arbreDe("HEAD");
  execFileSync(
    "git",
    ["commit", "--allow-empty", "-m", TITRE, "-m", replier(resume), "-m", `Arbre-relu: ${arbre}`],
    { stdio: "inherit" },
  );
  dire(["", `BON À SORTIR — verdict inscrit pour l'arbre ${arbre}.`]);
}

function verifier(commit) {
  if (aUnVerdict(commit)) {
    dire([`Verdict du gardien : BON À SORTIR (${arbreDe(commit)}).`]);
    return;
  }
  refuser([
    "REFUSÉ : ce changement n'a pas le verdict du gardien (règle C-14).",
    'Le rôle `chef-de-projet` doit le relire en entier, puis lancer `pnpm gardien bon "…"`.',
    "Un verdict ne vaut que pour ce qui a été relu : tout commit ajouté ensuite l'annule.",
  ]);
}

/** Git donne sur l'entrée une ligne par branche poussée : locale, commit, distante, commit. */
function avantPush() {
  let entree = "";
  try {
    entree = require("node:fs").readFileSync(0, "utf8");
  } catch {
    entree = "";
  }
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
  else if (commande === "verifie") verifier(reste[0] ?? "HEAD");
  else if (commande === "avant-push") avantPush();
  else refuser([`Commande inconnue : ${commande}. Voir l'en-tête de scripts/regles/gardien.cjs.`]);
}

if (require.main === module) principal();

module.exports = { MARQUE, replier };
