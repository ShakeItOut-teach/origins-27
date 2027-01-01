const fs = require("node:fs");
const path = require("node:path");

const CITES = /(?:src|href)="(\/assets\/[\w.-]+\.(?:js|css))"/g;
const PAUSE_MS = Number(process.env.O27_PAUSE_MS ?? 10_000);
const GENRE = { ".js": /javascript/, ".css": /text\/css/ };

const citesPar = (page) => [...new Set([...page.matchAll(CITES)].map(([, adresse]) => adresse))];

async function demander(adresse) {
  const reponse = await fetch(adresse, {
    headers: { "Cache-Control": "no-cache" },
    signal: AbortSignal.timeout(20_000),
  });
  const texte = await reponse.text();
  return { code: reponse.status, genre: reponse.headers.get("content-type") ?? "", texte };
}

async function defautsDe(site, cites) {
  const defauts = [];
  for (const cite of cites) {
    const { code, genre, texte } = await demander(`${site}${cite}`);
    if (code !== 200 || texte === "" || !GENRE[path.extname(cite)].test(genre)) {
      defauts.push(`${cite} : ${String(code)} ${genre}`);
    }
  }
  return defauts;
}

async function regarder(site, attendus) {
  try {
    const { code, genre, texte } = await demander(`${site}/`);
    const cites = citesPar(texte);
    if (code !== 200 || !genre.includes("text/html") || cites.length === 0) {
      return { etat: "casse", detail: `la page : ${String(code)} ${genre}` };
    }
    const defauts = await defautsDe(site, cites);
    if (defauts.length > 0) return { etat: "casse", detail: defauts.join(", ") };
    const estNeuf = attendus.every((un) => cites.includes(un));
    return estNeuf ? { etat: "bon", detail: "" } : { etat: "ancien", detail: "l'ancienne page" };
  } catch (erreur) {
    return { etat: "casse", detail: erreur.message };
  }
}

async function attendreLeSite(site, { attendus, essais, pauseMs }) {
  let vu = { etat: "casse", detail: "jamais demandé" };
  for (let essai = 1; essai <= essais; essai += 1) {
    vu = await regarder(site, attendus);
    console.log(`${site}, essai ${String(essai)} : ${vu.etat} ${vu.detail}`);
    if (vu.etat === "bon") return vu;
    if (essai < essais) await new Promise((suite) => setTimeout(suite, pauseMs));
  }
  return vu;
}

const PIRE = ["bon", "ancien", "casse"];

async function etatDuSite(dossier, sites, { essais, pauseMs }) {
  const attendus =
    dossier === null ? [] : citesPar(fs.readFileSync(path.join(dossier, "index.html"), "utf8"));
  const etats = [];
  for (const site of sites) {
    etats.push((await attendreLeSite(site, { attendus, essais, pauseMs })).etat);
  }
  return PIRE[Math.max(...etats.map((etat) => PIRE.indexOf(etat)))];
}

async function principal() {
  const [dossier, ...sites] = process.argv.slice(2);
  const etat = await etatDuSite(dossier, sites, { essais: 18, pauseMs: PAUSE_MS });
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `etat=${etat}\n`);
  if (etat === "bon") return;
  const dit =
    etat === "ancien"
      ? "le site répond, mais montre encore la version d'avant"
      : "le site ne répond pas";
  console.log(`::error title=Mise en ligne::${dit}`);
  process.exit(1);
}

if (require.main === module) void principal();

module.exports = { PAUSE_MS, citesPar, etatDuSite };
