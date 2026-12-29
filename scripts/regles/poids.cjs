// `pnpm poids` : le budget de poids du premier chargement (règle F-15).
// À lancer après `pnpm build`. Les plafonds sont dans budgets.json et ne montent que par un ADR.
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");

const RACINE = path.resolve(__dirname, "..", "..");
const SITE = path.join(RACINE, "packages", "client", "dist");
const BUDGETS = JSON.parse(fs.readFileSync(path.join(__dirname, "budgets.json"), "utf8"));

const compresse = (chemin) => zlib.gzipSync(fs.readFileSync(chemin), { level: 9 }).length;
const enKo = (octets) => `${(octets / 1024).toFixed(1)} Ko`;

/** Ce que la page d'entrée demande d'emblée : ses scripts et ses feuilles de style. */
function fichiersDEntree() {
  const page = fs.readFileSync(path.join(SITE, "index.html"), "utf8");
  const liens = [...page.matchAll(/(?:src|href)="\/?(assets\/[^"]+\.(js|css))"/g)];
  return liens.map(([, chemin, genre]) => ({ chemin, genre }));
}

function fichiersDesLangues() {
  const page = fs.readFileSync(path.join(SITE, "index.html"), "utf8");
  const [, script = ""] = /<script data-language[^>]*>([\s\S]*?)<\/script>/.exec(page) ?? [];
  return [...script.matchAll(/"(?:fr|en)":"\/(assets\/[^"]+\.js)"/g)].map(([, chemin]) => chemin);
}

function dansLaPage(page, balise) {
  const ecrits = page.matchAll(
    new RegExp(`<${balise}(?![^>]* src=)[^>]*>([\\s\\S]*?)</${balise}>`, "g"),
  );
  return [...ecrits].reduce(
    (total, [, corps]) => total + zlib.gzipSync(corps, { level: 9 }).length,
    0,
  );
}

function principal() {
  if (!fs.existsSync(path.join(SITE, "index.html"))) {
    console.error("Le site n'est pas construit : lance `pnpm build` d'abord.");
    process.exit(1);
  }
  const entree = fichiersDEntree();
  if (!entree.some((fichier) => fichier.genre === "js")) {
    console.error("Aucun script trouvé dans la page d'entrée : la mesure ne voudrait rien dire.");
    process.exit(1);
  }
  const langues = fichiersDesLangues();
  if (langues.length !== 2) {
    console.error("Les deux fichiers de langue sont introuvables dans la page d'entrée.");
    process.exit(1);
  }
  const langue = Math.max(...langues.map((chemin) => compresse(path.join(SITE, chemin))));
  const poidsDe = (genre) =>
    entree
      .filter((fichier) => fichier.genre === genre)
      .reduce((total, fichier) => total + compresse(path.join(SITE, fichier.chemin)), 0);
  const page = fs.readFileSync(path.join(SITE, "index.html"), "utf8");
  const code = poidsDe("js") + langue + dansLaPage(page, "script");
  const styles = poidsDe("css") + dansLaPage(page, "style");
  const mesures = [
    ["Code du premier chargement", code, BUDGETS.code_premier_chargement_ko],
    ["Styles du premier chargement", styles, BUDGETS.styles_premier_chargement_ko],
  ];
  let depasse = false;
  for (const [quoi, octets, plafondKo] of mesures) {
    const trop = octets > plafondKo * 1024;
    depasse ||= trop;
    console.log(
      `${trop ? "✗" : "✓"} ${quoi.padEnd(30)} ${enKo(octets).padStart(10)}  (${String(octets)} octets, plafond ${String(plafondKo)} Ko)`,
    );
  }
  console.log(`  dont les textes de la langue la plus lourde ${enKo(langue)}`);
  if (depasse) {
    console.error("Budget de poids dépassé (règle F-15) : allège, ou charge à la demande.");
    process.exit(1);
  }
}

module.exports = { dansLaPage };
if (require.main === module) principal();
