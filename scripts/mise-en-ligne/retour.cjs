const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const { PAUSE_MS, etatDuSite } = require("./site-repond.cjs");

const CLOUDFLARE = "https://api.cloudflare.com/client/v4";
const PROJET = "origins-27";
const SAUVEGARDE = "packages/core/src/save-version.ts";
const MIGRATIONS = "supabase/migrations/";

const versionDans = (texte) => /export const SAVE_VERSION = (\d+);/.exec(texte)?.[1] ?? null;

function raisonsDeRester({ avant, apres, changes }) {
  const raisons = [];
  const [ancienne, neuve] = [versionDans(avant), versionDans(apres)];
  if (ancienne === null || ancienne !== neuve) {
    raisons.push(`la sauvegarde passe de ${ancienne ?? "?"} à ${neuve ?? "?"}`);
  }
  const migrations = changes.filter((nom) => nom.startsWith(MIGRATIONS));
  if (migrations.length > 0) raisons.push(`la base a changé (${migrations.join(", ")})`);
  return raisons;
}

function comparer(enLigne, dossier) {
  const git = (...args) =>
    execFileSync("git", args, { cwd: dossier, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  return raisonsDeRester({
    avant: git("show", `${enLigne}:${SAUVEGARDE}`),
    apres: git("show", `HEAD:${SAUVEGARDE}`),
    changes: git("diff", "--name-only", "-z", "--no-renames", enLigne, "HEAD")
      .split("\0")
      .filter((nom) => nom !== ""),
  });
}

async function cloudflare(chemin, method = "GET") {
  const { CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN, CLOUDFLARE_API = CLOUDFLARE } = process.env;
  const adresse = `${CLOUDFLARE_API}/accounts/${CLOUDFLARE_ACCOUNT_ID}/pages/projects/${PROJET}${chemin}`;
  const reponse = await fetch(adresse, {
    method,
    headers: { Authorization: `Bearer ${CLOUDFLARE_API_TOKEN}` },
    signal: AbortSignal.timeout(30_000),
  });
  const corps = await reponse.json();
  if (!reponse.ok || corps.success !== true) {
    throw new Error(`Cloudflare répond ${String(reponse.status)}`);
  }
  return corps.result;
}

const erreurDite = (texte) => {
  console.log(`::error title=Retour du site::${texte}`);
  process.exitCode = 1;
};

async function noter() {
  const { canonical_deployment: enLigne } = await cloudflare("");
  if (typeof enLigne?.id !== "string") throw new Error("aucune version en ligne connue");
  fs.appendFileSync(process.env.GITHUB_OUTPUT, `version=${enLigne.id}\n`);
}

async function revenir([version, enLigne, dossier, ...sites]) {
  if (version === "" || enLigne === "") {
    erreurDite("SITE CASSÉ, retour impossible : la version d'avant n'a pas pu être notée.");
    return;
  }
  const raisons = comparer(enLigne, dossier);
  if (raisons.length > 0) {
    erreurDite(
      `SITE CASSÉ, pas de retour automatique : ${raisons.join(" et ")}. L'ancien jeu refuserait les parties récentes : réparer vers l'avant.`,
    );
    return;
  }
  await cloudflare(`/deployments/${version}/rollback`, "POST");
  const etat = await etatDuSite(null, sites, { essais: 12, pauseMs: PAUSE_MS });
  erreurDite(
    etat === "bon"
      ? "La nouvelle version ne répondait pas : le site est revenu à celle d'avant."
      : "SITE CASSÉ : revenu à la version d'avant, et il ne répond toujours pas.",
  );
}

async function principal() {
  const [commande, ...reste] = process.argv.slice(2);
  try {
    await (commande === "noter" ? noter() : revenir(reste));
  } catch (erreur) {
    erreurDite(`SITE À REGARDER, « ${commande} » a échoué : ${erreur.message}`);
  }
}

if (require.main === module) void principal();

module.exports = { raisonsDeRester };
