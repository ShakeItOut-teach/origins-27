const assert = require("node:assert/strict");
const { execFileSync, spawnSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");
const { enchainer, etapes } = require("./avant-envoi.cjs");
const { derniereReussie } = require("./derniere-en-ligne.cjs");
const { TITRE } = require("./gardien.cjs");
const { lireMode } = require("./mode.cjs");
const { SENSIBLES, estSensible } = require("./sensibles.cjs");

for (const cle of Object.keys(process.env)) {
  if (cle.startsWith("GIT_")) delete process.env[cle];
}

const RACINE = path.resolve(__dirname, "..", "..");
const MODE = "docs/regles/mode.json";
const ATELIER = '{ "mode": "atelier" }\n';
const ECRAN = "packages/client/src/ui/Stock.tsx";
const SERVEUR = "packages/server/src/router.ts";
const SAUVEGARDE = "packages/core/src/save-version.ts";

function depotJetable(t, mode) {
  const dossier = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "atelier-")));
  t.after(() => fs.rmSync(dossier, { recursive: true, force: true }));
  const git = (...args) =>
    execFileSync("git", args, { cwd: dossier, encoding: "utf8", stdio: "pipe" }).trim();
  const ecrire = (nom, contenu) => {
    fs.mkdirSync(path.dirname(path.join(dossier, nom)), { recursive: true });
    fs.writeFileSync(path.join(dossier, nom), contenu);
    git("add", "-A");
    git("commit", "-q", "-m", "x");
  };
  const verdict = () => {
    const arbre = git("rev-parse", "HEAD^{tree}");
    git("commit", "-q", "--allow-empty", "-m", TITRE, "-m", `Arbre-relu: ${arbre}`);
  };
  const gardien = (args, input = "") =>
    spawnSync(process.execPath, [path.join(__dirname, "gardien.cjs"), ...args], {
      cwd: dossier,
      encoding: "utf8",
      input,
    });
  git("init", "-q", "-b", "main");
  assert.equal(fs.realpathSync(git("rev-parse", "--show-toplevel")), dossier);
  git("config", "user.email", "essai@exemple.invalid");
  git("config", "user.name", "essai");
  git("config", "commit.gpgsign", "false");
  git("config", "core.hooksPath", "aucun");
  if (mode !== null) ecrire(MODE, mode);
  ecrire(SERVEUR, "serveur 1\n");
  ecrire(SAUVEGARDE, "sauvegarde 1\n");
  ecrire(ECRAN, "écran 1\n");
  verdict();
  const passe = () => gardien(["verifie"]).status === 0;
  return { dossier, git, ecrire, verdict, gardien, passe };
}

test("mode : seul « atelier » écrit en toutes lettres allège, tout le reste est « lance »", () => {
  assert.equal(lireMode(ATELIER), "atelier");
  for (const texte of ['{ "mode": "lance" }', '{ "mode": "Atelier" }', "{}", "null", "", "{ab"]) {
    assert.equal(lireMode(texte), "lance", texte);
  }
});

test("mode : le fichier du dépôt porte une des deux valeurs connues", () => {
  const lu = JSON.parse(fs.readFileSync(path.join(RACINE, MODE), "utf8"));
  assert.ok(["atelier", "lance"].includes(lu.mode));
});

test("sensibles : chaque ligne de la liste désigne un fichier qui existe", () => {
  const sortie = execFileSync("git", ["ls-files", "-z"], { cwd: RACINE, encoding: "utf8" });
  const noms = [...sortie.split("\0"), MODE];
  for (const debut of Object.values(SENSIBLES).flat()) {
    assert.ok(
      noms.some((nom) => nom.startsWith(debut)),
      debut,
    );
  }
});

test("sensibles : le serveur, les parties et la barrière oui, un écran ou un dessin non", () => {
  const oui = [SERVEUR, SAUVEGARDE, MODE, "supabase/migrations/1.sql", ".github/workflows/ci.yml"];
  for (const nom of [...oui, "packages/client/public/sw.js", "LEFTHOOK.yml"]) {
    assert.equal(estSensible(nom), true, nom);
  }
  for (const nom of [ECRAN, "docs/adr/0001-x.md", "docs/regles/communes.md", "x/supabase/a"]) {
    assert.equal(estSensible(nom), false, nom);
  }
});

test("sensibles : aucun fichier du site qui tient la session ou efface la partie n'y échappe", () => {
  const tient =
    /\b(?:SESSION_KEY|SAVE_KEY|createApi|forgetGame|dropOrphanGame|startOver|deleteAccount\(\)|loadSession)\b|register\("\/sw\.js"\)/;
  const sortie = execFileSync("git", ["ls-files", "-z", "packages/client/src"], {
    cwd: RACINE,
    encoding: "utf8",
  });
  const code = sortie
    .split("\0")
    .filter((nom) => /\.tsx?$/.test(nom) && !/\.(?:test|fixture)\./.test(nom))
    .filter((nom) => tient.test(fs.readFileSync(path.join(RACINE, nom), "utf8")));
  assert.ok(code.includes("packages/client/src/main.tsx"));
  const ecrans = ["packages/client/src/ui/DeletePanel.tsx"];
  assert.deepEqual(
    code.filter((nom) => !estSensible(nom) && !ecrans.includes(nom)),
    [],
  );
});

test("avant l'envoi : en atelier les règles se jouent contre main, et un refus arrête tout", () => {
  const commandes = etapes("atelier", "abc");
  assert.deepEqual(commandes[0], ["node", "scripts/regles/index.cjs"]);
  assert.ok(commandes[1].join(" ").endsWith("--from abc --to HEAD"));
  assert.deepEqual(etapes("lance", "abc"), [["pnpm", "check"]]);
  const jouees = [];
  const refuse = (commande) => jouees.push(commande);
  assert.equal(enchainer(commandes, refuse), 1);
  assert.equal(jouees.length, 1);
  assert.equal(
    enchainer(commandes, () => 0),
    0,
  );
});

test("CI : sur main, les règles se comparent aussi au dernier commit mis en ligne", () => {
  const sha = "a".repeat(40);
  const passage = (suite) => ({ workflow_runs: [{ head_sha: sha, conclusion: suite }] });
  assert.equal(derniereReussie(passage("success")), sha);
  for (const autre of [passage("failure"), passage("cancelled"), { workflow_runs: [] }, {}]) {
    assert.throws(() => derniereReussie(autre));
  }
  const ci = fs.readFileSync(path.join(RACINE, ".github/workflows/ci.yml"), "utf8");
  const etape = ci.split(/^ {6}- (?=name:)/m).find((texte) => texte.includes("derniere-en-ligne"));
  assert.match(etape ?? "", /if: github\.event_name == 'push'/);
  assert.match(etape ?? "", /REGLES_BASE="?\$\(node scripts\/regles\/derniere-en-ligne\.cjs\)/);
  assert.match(etape ?? "", /pnpm regles/);
});

test("atelier : sans fichier sensible, rien à relire ; avec, il faut une relecture", (t) => {
  const { ecrire, gardien, passe, verdict } = depotJetable(t, ATELIER);
  ecrire(ECRAN, "écran 2\n");
  assert.equal(passe(), true);
  assert.match(gardien(["sensible"]).stdout, /Sensible : non/);
  ecrire(SERVEUR, "serveur 2\n");
  assert.equal(passe(), false);
  assert.match(gardien(["sensible"]).stdout, /Sensible : oui[^]*packages\/server\/src\/router\.ts/);
  verdict();
  assert.equal(passe(), true);
  ecrire(ECRAN, "écran 3\n");
  assert.equal(passe(), true);
});

test("atelier : un changement sensible ne se cache pas derrière les commits suivants", (t) => {
  const { ecrire, git, gardien, passe } = depotJetable(t, ATELIER);
  ecrire(SAUVEGARDE, "sauvegarde 2\n");
  for (let i = 0; i < 4; i += 1) ecrire(ECRAN, `écran ${String(i + 10)}\n`);
  assert.equal(passe(), false);
  const ligne = (branche) => `refs/heads/x ${git("rev-parse", "HEAD")} refs/heads/${branche} 0\n`;
  assert.equal(gardien(["avant-push"], ligne("main")).status, 1);
  assert.equal(gardien(["avant-push"], ligne("essai")).status, 0);
  ecrire(SAUVEGARDE, "sauvegarde 1\n");
  assert.equal(passe(), true);
});

test("atelier : supprimer ou renommer un fichier sensible se voit", (t) => {
  const { git, passe } = depotJetable(t, ATELIER);
  git("mv", SAUVEGARDE, "packages/core/src/autre.ts");
  git("commit", "-q", "-m", "x");
  assert.equal(passe(), false);
});

test("atelier : une branche relue garde sa relecture une fois réunie au lot", (t) => {
  const { ecrire, git, passe, verdict } = depotJetable(t, ATELIER);
  git("checkout", "-q", "-b", "relue");
  ecrire(SERVEUR, "serveur 2\n");
  verdict();
  git("checkout", "-q", "main");
  ecrire(ECRAN, "écran 2\n");
  git("merge", "-q", "--no-ff", "-m", "lot", "relue");
  assert.equal(passe(), true);
  ecrire(SERVEUR, "serveur 3\n");
  assert.equal(passe(), false);
});

test("atelier : deux branches relues à part demandent une relecture de leur réunion", (t) => {
  const { ecrire, git, passe, verdict } = depotJetable(t, ATELIER);
  git("checkout", "-q", "-b", "relue");
  ecrire(SERVEUR, "serveur 2\n");
  verdict();
  git("checkout", "-q", "main");
  ecrire(SAUVEGARDE, "sauvegarde 2\n");
  verdict();
  git("merge", "-q", "--no-ff", "-m", "lot", "relue");
  assert.equal(passe(), false);
});

test("atelier : une vieille branche relue ne remet pas en ligne l'ancien serveur", (t) => {
  const { ecrire, git, passe, verdict } = depotJetable(t, ATELIER);
  git("checkout", "-q", "-b", "vieille");
  ecrire(ECRAN, "écran 2\n");
  verdict();
  git("checkout", "-q", "main");
  ecrire(SERVEUR, "serveur réparé\n");
  verdict();
  git("checkout", "-q", "vieille");
  git("merge", "-q", "-s", "ours", "-m", "lot", "main");
  ecrire(ECRAN, "écran 3\n");
  assert.equal(passe(), false);
});

test("lance, absent ou illisible : tout changement de code demande le verdict", (t) => {
  for (const mode of ['{ "mode": "lance" }\n', "{ illisible\n", null]) {
    const { ecrire, passe, verdict } = depotJetable(t, mode);
    assert.equal(passe(), true);
    ecrire("docs/plans/a.md", "document\n");
    assert.equal(passe(), true);
    ecrire(ECRAN, "écran 2\n");
    assert.equal(passe(), false);
    verdict();
    assert.equal(passe(), true);
    ecrire(ECRAN, "écran 3\n");
    assert.equal(passe(), false);
  }
});

test("le mode lui-même ne s'allège pas sans relecture", (t) => {
  const { ecrire, passe } = depotJetable(t, '{ "mode": "lance" }\n');
  ecrire(MODE, ATELIER);
  ecrire(ECRAN, "écran 2\n");
  assert.equal(passe(), false);
});

test("bon : en atelier il inscrit sans rejouer les contrôles, en mode lance il les rejoue", (t) => {
  const inscrire = (mode) => {
    const { dossier, ecrire, git, gardien, passe } = depotJetable(t, mode);
    git("remote", "add", "origin", dossier);
    git("fetch", "-q", "origin", "main");
    git("checkout", "-q", "-b", "travail");
    ecrire("package.json", '{ "scripts": { "check": "node -e process.exit(1)" } }\n');
    ecrire(SERVEUR, "serveur 2\n");
    const bon = gardien(["bon", "Relu une fois : le serveur de l'essai."]);
    return { bon: bon.status, passe: passe(), titre: git("log", "-1", "--format=%s") };
  };
  assert.deepEqual(inscrire(ATELIER), { bon: 0, passe: true, titre: TITRE });
  assert.deepEqual(inscrire('{ "mode": "lance" }\n'), { bon: 1, passe: false, titre: "x" });
});
