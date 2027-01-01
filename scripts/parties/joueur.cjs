const { sleep } = require("../video/navigateur.cjs");

const PATIENCE_MS = 120_000;
const PAS_MS = 100;

const parNom = (nom) => `[data-testid="${nom}"]`;

async function jusqua(page, quoi, expression) {
  const limite = Date.now() + PATIENCE_MS;
  let panne = null;
  while (Date.now() < limite) {
    try {
      const vu = await page.evaluate(expression);
      if (vu !== null && vu !== false && vu !== undefined) return vu;
      panne = null;
    } catch (erreur) {
      panne = erreur;
    }
    await sleep(PAS_MS);
  }
  const ecran = await page
    .evaluate("document.body.innerText.slice(0, 400)")
    .catch(() => "illisible");
  const detail = panne === null ? "" : ` (${panne.message})`;
  throw new Error(`jamais vu : ${quoi}${detail}\nÀ l'écran :\n${ecran}`);
}

const centreTouchable = (selecteurs) => `(() => {
  for (const selecteur of ${JSON.stringify(selecteurs)}) {
    for (const element of document.querySelectorAll(selecteur)) {
      if (!element.checkVisibility({ visibilityProperty: true }) || element.disabled) continue;
      element.scrollIntoView({ block: "center", inline: "center", behavior: "instant" });
      const boite = element.getBoundingClientRect();
      const [x, y] = [boite.x + boite.width / 2, boite.y + boite.height / 2];
      const dessus = document.elementFromPoint(x, y);
      if (dessus !== null && element.contains(dessus)) return { x, y, selecteur };
    }
  }
  return null;
})()`;

async function toucherUn(page, selecteurs) {
  const point = await page.evaluate(centreTouchable(selecteurs)).catch(() => null);
  if (point === null) return null;
  await sleep(PAS_MS);
  const encore = await page.evaluate(centreTouchable([point.selecteur])).catch(() => null);
  if (encore === null || encore.x !== point.x || encore.y !== point.y) return null;
  await page.tapAt(point.x, point.y);
  return point.selecteur;
}

async function toucherJusqua(page, quoi, selecteurs, atteint) {
  const limite = Date.now() + PATIENCE_MS;
  while (Date.now() < limite) {
    if ((await page.evaluate(atteint).catch(() => false)) === true) return;
    await toucherUn(page, selecteurs);
    await sleep(PAS_MS);
  }
  await jusqua(page, quoi, atteint);
}

const estLa = (nom) => `document.querySelector('${parNom(nom)}') !== null`;

async function ouvrirJoueur(navigateur, site, { taille, avant }) {
  const page = await navigateur.page(taille);
  const pannes = [];
  await page.call("Network.enable");
  await page.call("Log.enable");
  page.on("Runtime.exceptionThrown", ({ exceptionDetails }) => {
    pannes.push(exceptionDetails.exception?.description ?? exceptionDetails.text);
  });
  page.on("Runtime.consoleAPICalled", ({ type, args }) => {
    if (type !== "error" && type !== "assert") return;
    pannes.push(args.map((un) => un.value ?? un.description ?? "").join(" "));
  });
  page.on("Log.entryAdded", ({ entry }) => {
    if (entry.level === "error") pannes.push(`${entry.text} ${entry.url ?? ""}`);
  });
  page.on("Network.requestWillBeSent", ({ request }) => {
    const estDehors = !request.url.startsWith(site.base) && !/^(?:data|blob):/.test(request.url);
    if (estDehors) pannes.push(`demande partie hors de l'essai : ${request.url}`);
  });
  if (avant !== undefined) await page.before(avant);
  return { page, pannes };
}

module.exports = { estLa, jusqua, ouvrirJoueur, parNom, toucherJusqua, toucherUn };
