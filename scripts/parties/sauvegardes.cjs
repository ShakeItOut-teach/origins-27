const fs = require("node:fs");
const path = require("node:path");

const CORE = path.join(__dirname, "../../packages/core/src");
const IDS = path.join(__dirname, "../../packages/data/src/ids.ts");
const PARTIE = "o27.partie-essai.v1";

const lire = (fichier) => fs.readFileSync(fichier, "utf8");

const versionDuMoteur = () =>
  Number(/export const SAVE_VERSION = (\d+);/.exec(lire(path.join(CORE, "save-version.ts")))?.[1]);

function exempleAvant(version) {
  for (let avant = version - 1; avant > 0; avant -= 1) {
    try {
      return exempleFige(avant);
    } catch {
      continue;
    }
  }
  throw new Error(`Aucun exemple figé d'avant la version ${String(version)} (règle B-20).`);
}

function exempleFige(version) {
  const debut = `'{"version":${String(version)},`;
  for (const nom of fs.readdirSync(CORE).filter((un) => /^saves.*\.fixture\.ts$/.test(un))) {
    const ligne = lire(path.join(CORE, nom))
      .split("\n")
      .find((une) => une.trim().startsWith(debut));
    if (ligne !== undefined) return JSON.parse(ligne.trim().replace(/^'|';?$/g, ""));
  }
  throw new Error(`Aucun exemple figé de la version ${String(version)} (règle B-20).`);
}

const tutosConnus = () =>
  lire(IDS)
    .match(/TUTORIAL_IDS = \[([^\]]*)\]/)[1]
    .match(/\w+/g);

function appareilAvec(partie, vitesse) {
  const range = {
    "o27.langue": "fr",
    "o27.essai.vitesse": String(vitesse),
    "o27.tutos.v1": JSON.stringify({ done: tutosConnus(), skipped: [] }),
    [PARTIE]: JSON.stringify(partie),
  };
  return `(() => {
    if (sessionStorage.getItem("essai") !== null) return;
    sessionStorage.setItem("essai", "1");
    localStorage.clear();
    for (const [cle, valeur] of Object.entries(${JSON.stringify(range)})) localStorage.setItem(cle, valeur);
    localStorage.setItem("o27.essai.horloge", JSON.stringify({
      real: Date.now(), game: ${String(partie.now)}, speed: ${String(vitesse)},
    }));
  })()`;
}

const appareilNeuf = `(() => {
  if (sessionStorage.getItem("essai") !== null) return;
  sessionStorage.setItem("essai", "1");
  localStorage.clear();
  localStorage.setItem("o27.langue", "fr");
})()`;

const gardee = `JSON.parse(localStorage.getItem("${PARTIE}") ?? "null")`;

module.exports = { appareilAvec, appareilNeuf, exempleAvant, exempleFige, gardee, versionDuMoteur };
