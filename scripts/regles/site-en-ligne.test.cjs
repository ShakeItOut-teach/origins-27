const assert = require("node:assert/strict");
const { execFileSync, spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");
const { raisonsDeRester } = require("../mise-en-ligne/retour.cjs");
const { citesPar } = require("../mise-en-ligne/site-repond.cjs");

for (const cle of Object.keys(process.env)) {
  if (cle.startsWith("GIT_")) delete process.env[cle];
}

const SCRIPTS = path.join(__dirname, "../mise-en-ligne");
const version = (n) => `export const SAVE_VERSION = ${String(n)};\n`;
const page = (nom) => `<script type="module" src="/assets/index-${nom}.js"></script>`;

async function monde(t, { enLigne, casse = () => false }) {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), "site-"));
  const etat = { enLigne, retours: [], envois: [] };
  const serveur = http.createServer((demande, reponse) => {
    const dire = (code, genre, corps) => {
      reponse.writeHead(code, { "Content-Type": genre }).end(corps);
    };
    if (demande.url.startsWith("/cf/")) {
      const retour = /deployments\/([\w-]+)\/rollback$/.exec(demande.url)?.[1];
      if (retour !== undefined && demande.method === "POST") {
        etat.retours.push(retour);
        etat.enLigne = "ancien";
      }
      const demandee = new URL(demande.url, "http://local").searchParams.get("page");
      const result = etat.envois[Number(demandee) - 1] ?? [];
      dire(200, "application/json", JSON.stringify({ success: true, result }));
    } else if (casse(etat.enLigne)) dire(200, "text/html", "<p>panne</p>");
    else if (demande.url === "/") dire(200, "text/html", page(etat.enLigne));
    else if (demande.url.includes(etat.enLigne)) dire(200, "text/javascript", "jeu();");
    else dire(404, "text/html", "absent");
  });
  await new Promise((pret) => serveur.listen(0, "127.0.0.1", pret));
  t.after(() => {
    serveur.closeAllConnections();
    serveur.close();
    fs.rmSync(dossier, { recursive: true, force: true });
  });
  const adresse = `http://127.0.0.1:${String(serveur.address().port)}`;
  const sortie = path.join(dossier, "sortie");
  const lancer = (nom, ...args) =>
    new Promise((finir) => {
      const enfant = spawn(process.execPath, [path.join(SCRIPTS, nom), ...args], {
        env: {
          ...process.env,
          CLOUDFLARE_API: `${adresse}/cf`,
          CLOUDFLARE_ACCOUNT_ID: "compte",
          CLOUDFLARE_API_TOKEN: "jeton",
          GITHUB_OUTPUT: sortie,
          O27_PAUSE_MS: "1",
        },
      });
      let texte = "";
      enfant.stdout.on("data", (morceau) => (texte += String(morceau)));
      enfant.on("close", (code) => finir({ code, texte }));
    });
  return { adresse, dossier, etat, lancer, sortie };
}

function depot(dossier, { sauvegarde, migration }) {
  const git = (...args) =>
    execFileSync("git", args, { cwd: dossier, encoding: "utf8", stdio: "pipe" }).trim();
  const ecrire = (nom, contenu) => {
    fs.mkdirSync(path.dirname(path.join(dossier, nom)), { recursive: true });
    fs.writeFileSync(path.join(dossier, nom), contenu);
  };
  const noter = () => {
    git("add", "-A");
    git("-c", "user.name=essai", "-c", "user.email=essai@exemple.invalid", "commit", "-qm", "x");
    return git("rev-parse", "HEAD");
  };
  git("init", "-q");
  assert.equal(fs.realpathSync(git("rev-parse", "--show-toplevel")), fs.realpathSync(dossier));
  git("config", "core.hooksPath", "aucun");
  git("config", "commit.gpgsign", "false");
  ecrire("packages/core/src/save-version.ts", version(54));
  const avant = noter();
  ecrire("packages/core/src/save-version.ts", version(sauvegarde));
  ecrire("ecran.ts", "neuf\n");
  if (migration) ecrire("supabase/migrations/2.sql", "select 1;\n");
  noter();
  return avant;
}

test("B-27 : la page du jeu nomme ses scripts et ses styles", () => {
  const texte = `${page("a")}<link rel="stylesheet" href="/assets/index-b.css"><a href="/autre">`;
  assert.deepEqual(citesPar(texte), ["/assets/index-a.js", "/assets/index-b.css"]);
});

test("B-27 : le retour attend la même sauvegarde et la même base", () => {
  const change = (apres, ...changes) => raisonsDeRester({ avant: version(54), apres, changes });
  assert.deepEqual(change(version(54), "packages/client/src/ui/A.tsx"), []);
  assert.equal(change(version(55)).length, 1);
  assert.equal(change(version(54), "supabase/migrations/2.sql").length, 1);
  assert.equal(change("illisible").length, 1);
});

test("B-27 : le site est bon, ancien ou cassé", async (t) => {
  const voir = async (enLigne, casse) => {
    const { adresse, dossier, lancer, sortie } = await monde(t, { enLigne, casse });
    fs.writeFileSync(path.join(dossier, "index.html"), page("neuf"));
    const { code } = await lancer("site-repond.cjs", dossier, adresse);
    return [code, fs.readFileSync(sortie, "utf8").trim()];
  };
  assert.deepEqual(await voir("neuf"), [0, "etat=bon"]);
  assert.deepEqual(await voir("ancien"), [1, "etat=ancien"]);
  assert.deepEqual(await voir("neuf", () => true), [1, "etat=casse"]);
});

const envoi = (id, commit, { created_on = "2027-01-01T10:00:00Z", status = "success" } = {}) => ({
  id,
  created_on,
  environment: "production",
  latest_stage: { name: "deploy", status },
  deployment_trigger: { metadata: commit === null ? {} : { commit_hash: commit } },
});

async function envoyerUnSiteCasse(t, { change, envois }) {
  const casse = (enLigne) => enLigne === "neuf";
  const { adresse, dossier, etat, lancer, sortie } = await monde(t, { enLigne: "neuf", casse });
  const avant = depot(dossier, change);
  etat.envois = envois(avant);
  const note = await lancer("retour.cjs", "noter", avant);
  const dit = fs.existsSync(sortie) ? fs.readFileSync(sortie, "utf8") : "";
  const lu = (nom) => new RegExp(`^${nom}=(.*)$`, "m").exec(dit)?.[1] ?? "";
  const fin = await lancer(
    ...["retour.cjs", "revenir", lu("version"), lu("commit"), dossier, adresse],
  );
  assert.equal(fin.code, 1);
  return { retours: etat.retours, note, texte: fin.texte };
}

const MEME = { sauvegarde: 54, migration: false };
const AUTRE = "a".repeat(40);

test("B-27 : un site cassé revient à la version d'avant, et la CI échoue en le disant", async (t) => {
  const { retours, texte } = await envoyerUnSiteCasse(t, {
    change: MEME,
    envois: (avant) => [[envoi("bon", avant)]],
  });
  assert.deepEqual(retours, ["bon"]);
  assert.match(texte, /::error.*revenu à celle d'avant/);
});

test("B-27 : un envoi cassé dont la CI a été annulée n'est jamais la version d'avant", async (t) => {
  const { retours } = await envoyerUnSiteCasse(t, {
    change: MEME,
    envois: (avant) => [
      [envoi("annule", AUTRE), envoi("rate", avant, { status: "failure" })],
      [envoi("vieux", avant, { created_on: "2026-12-30T10:00:00Z" }), envoi("bon", avant)],
    ],
  });
  assert.deepEqual(retours, ["bon"]);
});

test("B-27 : une version remise à la main ne fait pas revenir à une vieille sauvegarde", async (t) => {
  const remise = envoi("remise-a-la-main", AUTRE);
  const avecLeCommit = await envoyerUnSiteCasse(t, {
    change: MEME,
    envois: (avant) => [[remise, envoi("bon", avant)]],
  });
  assert.deepEqual(avecLeCommit.retours, ["bon"]);
  const sansLeCommit = await envoyerUnSiteCasse(t, {
    change: MEME,
    envois: () => [[remise, envoi("sans-commit", null)]],
  });
  assert.deepEqual(sansLeCommit.retours, []);
  assert.match(sansLeCommit.note.texte, /::warning.*aucun envoi ne porte le commit/);
  assert.match(sansLeCommit.texte, /::error.*retour impossible/);
});

test("B-27 : sauvegarde ou base changée, version inconnue : aucun retour automatique", async (t) => {
  for (const [change, dit] of [
    [{ sauvegarde: 55, migration: false }, /pas de retour automatique.*54 à 55/],
    [{ sauvegarde: 54, migration: true }, /pas de retour automatique.*la base a changé/],
    [null, /retour impossible/],
  ]) {
    const { adresse, dossier, etat, lancer } = await monde(t, { enLigne: "neuf" });
    const avant = change === null ? "" : depot(dossier, change);
    const fin = await lancer("retour.cjs", "revenir", "ancienne", avant, dossier, adresse);
    assert.deepEqual(etat.retours, []);
    assert.equal(fin.code, 1);
    assert.match(fin.texte, dit);
  }
});

test("F-22, B-27 : rien ne part en ligne sans les parties jouées, et le retour est branché", () => {
  const ci = fs.readFileSync(path.join(__dirname, "../../.github/workflows/ci.yml"), "utf8");
  const travail = (nom) => ci.split(`\n  ${nom}:\n`)[1].split(/\n {2}[a-z-]+:\n/)[0];
  assert.match(travail("deploy"), /needs: \[[^\]]*\bparties\b/);
  assert.match(travail("parties"), /run: node scripts\/parties\/parties\.cjs site\n/);
  const etapes = ["retour.cjs noter", "pages deploy dist", "site-repond.cjs", "retour.cjs revenir"];
  const places = etapes.map((etape) => travail("deploy").indexOf(etape));
  assert.ok(places[0] > 0);
  assert.deepEqual(
    places,
    [...places].sort((a, b) => a - b),
  );
});

test("B-27 : le site part après le serveur", () => {
  const ci = fs.readFileSync(path.join(__dirname, "../../.github/workflows/ci.yml"), "utf8");
  const bloc = (travail) =>
    ci.split(/^ {2}(?=\S)/m).find((texte) => texte.startsWith(`${travail}:`)) ?? "";
  const attendus = (travail) => /^ {4}needs: \[(.*)\]$/m.exec(bloc(travail))?.[1].split(", ") ?? [];
  assert.ok(attendus("deploy").includes("deploy-server"));
  assert.deepEqual(attendus("deploy-server"), [
    "check",
    "parties",
    "mondes",
    "database",
    "gardien",
  ]);
  const etapes = [...bloc("deploy-server").matchAll(/^ {6}- (?:name: )?(.*)$/gm)].map(
    ([, nom]) => nom,
  );
  const envoi = etapes.indexOf("Déployer la fonction du jeu");
  assert.ok(envoi > 0);
  assert.deepEqual(etapes.slice(envoi + 1), ["La fonction répond et refuse un inconnu"]);
});
