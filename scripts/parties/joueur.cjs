const { sleep } = require("../video/navigateur.cjs");

const PATIENCE_MS = 120_000;
const PAS_MS = 100;
const REPIT_MS = 1_500;
const IMMOBILE_PX = 4;
const ENDROITS = [
  [0.5, 0.5],
  [0.5, 0.3],
  [0.3, 0.5],
  [0.7, 0.5],
  [0.5, 0.7],
];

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

const centreTouchable = (selecteurs, defile) => `(() => {
  for (const selecteur of ${JSON.stringify(selecteurs)}) {
    for (const element of document.querySelectorAll(selecteur)) {
      if (!element.checkVisibility({ visibilityProperty: true }) || element.disabled) continue;
      if (${String(defile)}) element.scrollIntoView({ block: "center", inline: "center", behavior: "instant" });
      const boite = element.getBoundingClientRect();
      for (const [dx, dy] of ${JSON.stringify(ENDROITS)}) {
        const [x, y] = [boite.x + boite.width * dx, boite.y + boite.height * dy];
        const dessus = document.elementFromPoint(x, y);
        if (dessus !== null && element.contains(dessus)) return { x, y, selecteur };
      }
    }
  }
  return null;
})()`;

const auRepos = (expression) =>
  `scheduler.postTask(() => ${expression}, { priority: "background" })`;

async function toucherUn(page, selecteurs, defile, ecran = null) {
  const point = await page.evaluate(centreTouchable(selecteurs, defile)).catch(() => null);
  if (point === null) return null;
  await sleep(PAS_MS);
  const vise = centreTouchable([point.selecteur], defile);
  const regard = ecran === null ? vise : auRepos(`({ vu: ${ecran.lire}, point: ${vise} })`);
  const lu = await page.evaluate(regard).catch(() => null);
  const encore = ecran === null || lu === null ? lu : lu.point;
  if (encore === null || (ecran !== null && !ecran.estLeMeme(lu.vu))) return null;
  if (Math.hypot(encore.x - point.x, encore.y - point.y) > IMMOBILE_PX) return null;
  await page.tapAt(encore.x, encore.y);
  return point.selecteur;
}

async function toucherJusqua(page, { quoi, selecteurs, atteint, repit = REPIT_MS, defile = true }) {
  const limite = Date.now() + PATIENCE_MS;
  let reprise = 0;
  while (Date.now() < limite) {
    if ((await page.evaluate(atteint).catch(() => false)) === true) return;
    if (Date.now() >= reprise && (await toucherUn(page, selecteurs, defile)) !== null) {
      reprise = Date.now() + repit;
    }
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

module.exports = { auRepos, estLa, jusqua, ouvrirJoueur, parNom, toucherJusqua, toucherUn };
